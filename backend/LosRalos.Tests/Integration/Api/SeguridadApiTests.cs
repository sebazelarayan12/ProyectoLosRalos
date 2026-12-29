using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using LosRalos.Application.Entities.Enums;
using LosRalos.Tests.Integration.Fixtures;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace LosRalos.Tests.Integration.Api;

public class SeguridadApiTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Respuestas_LlevanCabecerasDeSeguridad()
    {
        var resp = await api.Admin.GetAsync("/api/v1/profesionales");

        resp.Headers.CacheControl!.NoStore.Should().BeTrue();
        resp.Headers.GetValues("X-Content-Type-Options").Should().Equal("nosniff");
    }

    [Fact]
    public async Task TokenConRolAnterior_DejaDeServirAlCambiarElRol()
    {
        var id = Guid.NewGuid();
        await api.EnDbAsync(async db =>
        {
            db.Usuarios.Add(api.CrearUsuario(id, "Admin Temporal", "temporal@test.com", RolUsuario.Admin));
            await db.SaveChangesAsync();
        });
        using var cliente = await api.LoginAsync("temporal@test.com");
        (await cliente.GetAsync("/api/v1/usuarios")).StatusCode.Should().Be(HttpStatusCode.OK);

        await api.EnDbAsync(db => db.Usuarios.Where(u => u.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.Rol, RolUsuario.Administrativo)));

        (await cliente.GetAsync("/api/v1/usuarios")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task RateLimitGlobal_SeCuentaPorUsuarioYNoPorIp()
    {
        using var primero = await CrearYLoguearAsync("limite1@test.com");
        using var segundo = await CrearYLoguearAsync("limite2@test.com");

        HttpStatusCode ultimo = default;
        for (var i = 0; i < 101; i++)
            ultimo = (await primero.GetAsync("/api/v1/cargos")).StatusCode;

        ultimo.Should().Be(HttpStatusCode.TooManyRequests);
        (await segundo.GetAsync("/api/v1/cargos")).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Theory]
    [InlineData("")]
    [InlineData("corto")]
    public void Arranque_JwtSecretInvalido_Falla(string secreto)
    {
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseSetting("Jwt:Secret", secreto);
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
                new Dictionary<string, string?> { ["Jwt:Secret"] = secreto }));
        });

        var act = () => factory.CreateClient();

        act.Should().Throw<InvalidOperationException>().WithMessage("*Jwt:Secret*");
    }

    private async Task<HttpClient> CrearYLoguearAsync(string email)
    {
        await api.EnDbAsync(async db =>
        {
            db.Usuarios.Add(api.CrearUsuario(Guid.NewGuid(), email, email, RolUsuario.Administrativo));
            await db.SaveChangesAsync();
        });
        return await api.LoginAsync(email);
    }
}
