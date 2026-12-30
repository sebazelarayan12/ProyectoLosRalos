using System.Net.Http.Headers;
using System.Net.Http.Json;
using LosRalos.Application.DTOs.Auth;
using LosRalos.Application.DTOs.Profesionales;
using LosRalos.Application.Entities;
using LosRalos.Application.Entities.Enums;
using LosRalos.Application.Interfaces;
using LosRalos.Infrastructure.Persistence;
using LosRalos.Infrastructure.Persistence.Interceptors;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LosRalos.Tests.Integration.Fixtures;

/// <summary>
/// API real contra un Postgres efimero, compartida por todos los tests de una clase
/// (<c>IClassFixture</c>): un contenedor por clase en lugar de uno por test.
/// </summary>
public sealed class ApiFixture : IAsyncLifetime
{
    public const string AdminEmail = "admin@test.com";
    public const string AdministrativoEmail = "administrativo@test.com";
    private const string Password = "Test1234";

    private readonly BaseDeDatosDePrueba _postgres = new();
    private int _secuencia = 10_000_000;
    private Task<HttpClient>? _visor;

    public WebApplicationFactory<Program> Factory { get; private set; } = null!;
    public HttpClient Admin { get; private set; } = null!;
    public HttpClient Administrativo { get; private set; } = null!;
    public Guid AdminId { get; } = Guid.NewGuid();
    public Guid AdministrativoId { get; } = Guid.NewGuid();
    public string StoragePath { get; } = Path.Combine(Path.GetTempPath(), "losralos-fixture-" + Guid.NewGuid());

    public async Task InitializeAsync()
    {
        await _postgres.StartAsync();

        Factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureServices(services =>
            {
                var descriptor = services.Single(d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
                services.Remove(descriptor);
                services.AddDbContext<AppDbContext>((sp, opts) => opts
                    .UseNpgsql(_postgres.GetConnectionString())
                    .AddInterceptors(sp.GetRequiredService<TimestampInterceptor>()));
            });
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["Jwt:Secret"] = "test-secret-de-minimo-32-caracteres-ok",
                    ["Audit:HmacKey"] = "test-hmac-key-32-caracteres-minimo",
                    ["Storage:BasePath"] = StoragePath,
                    ["Storage:MaxFileSizeBytes"] = "1048576"
                }));
        });

        await EnDbAsync(async db =>
        {
            db.Usuarios.AddRange(
                CrearUsuario(AdminId, "Admin Test", AdminEmail, RolUsuario.Admin),
                CrearUsuario(AdministrativoId, "Administrativo Test", AdministrativoEmail, RolUsuario.Administrativo));
            await db.SaveChangesAsync();
        });

        Admin = await LoginAsync(AdminEmail);
        Administrativo = await LoginAsync(AdministrativoEmail);
    }

    public async Task DisposeAsync()
    {
        await Factory.DisposeAsync();
        await _postgres.DisposeAsync();
        if (Directory.Exists(StoragePath)) Directory.Delete(StoragePath, recursive: true);
    }

    public Usuario CrearUsuario(Guid id, string nombre, string email, RolUsuario rol) => new()
    {
        Id = id,
        Nombre = nombre,
        Email = email,
        PasswordHash = Factory.Services.GetRequiredService<IPasswordHasher>().Hash(Password),
        Rol = rol,
        Activo = true,
        FechaCreacion = DateTime.UtcNow,
        FechaActualizacion = DateTime.UtcNow
    };

    /// <summary>Se crea recien al pedirlo: el login admite 5 intentos por minuto y la mayoria de los tests no lo usa.</summary>
    public Task<HttpClient> VisorAsync() => _visor ??= CrearVisorAsync();

    private async Task<HttpClient> CrearVisorAsync()
    {
        const string email = "visor@test.com";
        await EnDbAsync(async db =>
        {
            db.Usuarios.Add(CrearUsuario(Guid.NewGuid(), "Visor Test", email, RolUsuario.Visor));
            await db.SaveChangesAsync();
        });
        return await LoginAsync(email);
    }

    public async Task<HttpClient> LoginAsync(string email)
    {
        var client = Factory.CreateClient();
        var resp = await client.PostAsJsonAsync("/api/v1/auth/login", new { email, password = Password });
        resp.EnsureSuccessStatusCode();
        var body = await resp.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body!.Token);
        return client;
    }

    public async Task EnDbAsync(Func<AppDbContext, Task> accion)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        await accion(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    public async Task<T> EnDbAsync<T>(Func<AppDbContext, Task<T>> consulta)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        return await consulta(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    /// <summary>DNI y CUIL unicos en cada llamada, para que los tests no choquen entre si.</summary>
    public ProfesionalRequest NuevoProfesional(string apellido = "Garcia")
    {
        var numero = Interlocked.Increment(ref _secuencia).ToString();
        return new ProfesionalRequest
        {
            Apellido = apellido,
            Nombre = "Juan",
            Dni = $"{numero[..2]}.{numero[2..5]}.{numero[5..]}",
            Cuil = $"20-{numero}-0",
            FechaNacimiento = new DateOnly(1985, 6, 15),
            Sexo = Sexo.Masculino,
            EstadoCivil = EstadoCivil.Soltero,
            Domicilio = "Calle Falsa 123",
            Localidad = "Los Ralos",
            Provincia = "Tucuman",
            Telefono = "381-0000000",
            Email = "profesional@test.com",
            Cargo = "Medico",
            AreaOperativa = "Los Ralos",
            TipoEfector = TipoEfector.Hospital,
            Nivel = Nivel.Universitario,
            Planta = Planta.PermanenteEfectivo,
            Tipo = TipoLegajo.Asistencial,
            FechaIngreso = new DateOnly(2020, 1, 1)
        };
    }

    public async Task<ProfesionalDetalleResponse> CrearProfesionalAsync(string apellido = "Garcia")
    {
        var resp = await Admin.PostAsJsonAsync("/api/v1/profesionales", NuevoProfesional(apellido));
        resp.EnsureSuccessStatusCode();
        return (await resp.Content.ReadFromJsonAsync<ProfesionalDetalleResponse>())!;
    }

    public async Task<Guid> SubirDocumentoAsync(Guid profesionalId, string tipo = "Titulo")
    {
        using var contenido = new MultipartFormDataContent
        {
            { new ByteArrayContent([0xFF, 0xD8, 0xFF, 0x00]), "archivo", "foto.jpg" },
            { new StringContent(tipo), "tipoDocumentoNombre" }
        };
        var resp = await Admin.PostAsync($"/api/v1/profesionales/{profesionalId}/documentos", contenido);
        resp.EnsureSuccessStatusCode();
        var body = await resp.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        return body.GetProperty("id").GetGuid();
    }
}
