using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using LosRalos.Tests.Integration.Fixtures;
using Microsoft.EntityFrameworkCore;

namespace LosRalos.Tests.Integration.Api;

/// <summary>
/// Un solo recorrido por test y pocos logins: el login admite 5 intentos cada 10 minutos por IP y el fixture ya usa 2.
/// </summary>
public class PasswordTemporalTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private const string PasswordPropia = "MiClavePropia1";

    [Fact]
    public async Task AltaYReset_ObliganAElegirUnaPasswordPropia()
    {
        // Alta: la password la genera el sistema y se devuelve una sola vez.
        var alta = await api.Admin.PostAsJsonAsync("/api/v1/usuarios",
            new { nombre = "Nueva Persona", email = "nueva@test.com", rol = "Visor" });
        alta.StatusCode.Should().Be(HttpStatusCode.Created);
        var creado = await LeerAsync(alta);
        var id = creado.GetProperty("id").GetGuid();
        var temporal = creado.GetProperty("passwordTemporal").GetString()!;
        temporal.Length.Should().BeGreaterThanOrEqualTo(12);
        (await api.Admin.GetStringAsync("/api/v1/usuarios")).Should().NotContain(temporal).And.NotContain("passwordTemporal");

        // Con la temporal entra, pero solo puede cambiarla o salir.
        using var cliente = await LoginAsync("nueva@test.com", temporal, debeCambiar: true);
        var bloqueado = await cliente.GetAsync("/api/v1/profesionales");
        bloqueado.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await LeerAsync(bloqueado)).GetProperty("type").GetString().Should().Be("PasswordChangeRequired");

        // Rechazos: no cambian nada y no son 401, que en la web cerraria la sesion.
        (await CambiarAsync(cliente, "incorrecta1", PasswordPropia)).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await CambiarAsync(cliente, temporal, temporal)).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await CambiarAsync(cliente, temporal, "sinnumero")).StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await cliente.GetAsync("/api/v1/profesionales")).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        (await CambiarAsync(cliente, temporal, PasswordPropia)).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await cliente.GetAsync("/api/v1/profesionales")).StatusCode.Should().Be(HttpStatusCode.OK);
        using var conPropia = await LoginAsync("nueva@test.com", PasswordPropia, debeCambiar: false);

        // Reset: corta tambien las sesiones que ya estaban abiertas.
        var reset = await api.Admin.PostAsync($"/api/v1/usuarios/{id}/reset-password", null);
        reset.StatusCode.Should().Be(HttpStatusCode.OK);
        var segunda = (await LeerAsync(reset)).GetProperty("passwordTemporal").GetString()!;
        segunda.Should().NotBe(temporal);
        (await conPropia.GetAsync("/api/v1/profesionales")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        using var trasReset = await LoginAsync("nueva@test.com", segunda, debeCambiar: true);
        (await trasReset.PostAsync("/api/v1/auth/logout", null)).StatusCode.Should().Be(HttpStatusCode.NoContent);

        var auditoria = await api.EnDbAsync(db => db.AuditLogs.AsNoTracking().Where(a => a.UsuarioId == id).ToListAsync());
        auditoria.Where(a => a.Accion.ToString() == "CambiarPassword").Should().ContainSingle();
        var detalles = await api.EnDbAsync(db => db.AuditLogs.Select(a => a.DetalleExtra).ToListAsync());
        detalles.Should().NotContain(d => d != null && (d.Contains(temporal) || d.Contains(segunda)));
    }

    [Fact]
    public async Task CambiarPassword_SinSesion_Devuelve401()
    {
        using var anonimo = api.Factory.CreateClient();

        (await CambiarAsync(anonimo, "Test1234", PasswordPropia)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task CambiarPassword_LimitaLosIntentosPorUsuario()
    {
        for (var i = 0; i < 5; i++)
            (await CambiarAsync(api.Administrativo, "incorrecta1", PasswordPropia)).StatusCode.Should().Be(HttpStatusCode.BadRequest);

        (await CambiarAsync(api.Administrativo, "Test1234", PasswordPropia)).StatusCode.Should().Be(HttpStatusCode.TooManyRequests);
        (await CambiarAsync(api.Admin, "incorrecta1", PasswordPropia)).StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UsuariosQueYaExistian_SiguenEntrandoSinCambioObligatorio()
        => (await api.Admin.GetAsync("/api/v1/profesionales")).StatusCode.Should().Be(HttpStatusCode.OK);

    private static Task<HttpResponseMessage> CambiarAsync(HttpClient cliente, string passwordActual, string passwordNueva)
        => cliente.PostAsJsonAsync("/api/v1/auth/cambiar-password", new { passwordActual, passwordNueva });

    private async Task<HttpClient> LoginAsync(string email, string password, bool debeCambiar)
    {
        var cliente = api.Factory.CreateClient();
        var resp = await cliente.PostAsJsonAsync("/api/v1/auth/login", new { email, password });
        resp.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await LeerAsync(resp);
        body.GetProperty("debeCambiarPassword").GetBoolean().Should().Be(debeCambiar);
        cliente.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", body.GetProperty("token").GetString());
        return cliente;
    }

    private static Task<JsonElement> LeerAsync(HttpResponseMessage resp) => resp.Content.ReadFromJsonAsync<JsonElement>();
}
