using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using LosRalos.Application.Entities.Enums;
using LosRalos.Tests.Integration.Fixtures;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LosRalos.Tests.Integration.Api;

public class RolVisorTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Theory]
    [InlineData("/api/v1/profesionales")]
    [InlineData("/api/v1/areas-operativas")]
    public async Task Visor_PuedeListar(string url)
    {
        var visor = await api.VisorAsync();

        (await visor.GetAsync(url)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Theory]
    [InlineData(false, "inline")]
    [InlineData(true, "attachment")]
    public async Task Visor_AbreLegajoYDocumento_YQuedaEnLaAuditoria(bool descargar, string disposicion)
    {
        var visor = await api.VisorAsync();
        var profesional = await api.CrearProfesionalAsync();
        var documentoId = await api.SubirDocumentoAsync(profesional.Id);

        var legajo = await visor.GetAsync($"/api/v1/profesionales/{profesional.Id}");
        var archivo = await visor.GetAsync($"/api/v1/documentos/{documentoId}/file?download={descargar}");

        legajo.StatusCode.Should().Be(HttpStatusCode.OK);
        archivo.StatusCode.Should().Be(HttpStatusCode.OK);
        archivo.Content.Headers.ContentDisposition!.DispositionType.Should().Be(disposicion);
        var acciones = await api.EnDbAsync(db => db.AuditLogs
            .Where(a => a.ProfesionalId == profesional.Id && a.NombreUsuario == "Visor Test")
            .Select(a => a.Accion).ToListAsync());
        acciones.Should().BeEquivalentTo([AccionAudit.VerLegajo, AccionAudit.VerDocumento]);
    }

    [Fact]
    public async Task Visor_NoPuedeModificarNada()
    {
        var visor = await api.VisorAsync();
        var profesional = await api.CrearProfesionalAsync();
        var documentoId = await api.SubirDocumentoAsync(profesional.Id);
        var legajo = $"/api/v1/profesionales/{profesional.Id}";

        HttpResponseMessage[] respuestas =
        [
            await visor.PostAsJsonAsync("/api/v1/profesionales", api.NuevoProfesional()),
            await visor.PatchAsJsonAsync(legajo, new { apellido = "Cambiado" }),
            await visor.DeleteAsync(legajo),
            await visor.PatchAsync($"{legajo}/reactivar", null),
            await visor.DeleteAsync($"{legajo}/definitivo"),
            await visor.PostAsync($"{legajo}/documentos", Archivo("tipoDocumentoNombre", "Titulo")),
            await visor.PostAsync($"{legajo}/documentos/lote", Archivo("segmentos", "[]")),
            await visor.DeleteAsync($"/api/v1/documentos/{documentoId}")
        ];

        respuestas.Select(r => r.StatusCode).Should().AllBeEquivalentTo(HttpStatusCode.Forbidden);
        var guardado = await api.EnDbAsync(db => db.Profesionales.AsNoTracking().SingleAsync(p => p.Id == profesional.Id));
        guardado.Apellido.Should().Be(profesional.Apellido);
        guardado.Activo.Should().BeTrue();
        var documentos = await api.EnDbAsync(db => db.Documentos.AsNoTracking()
            .Where(d => d.ProfesionalId == profesional.Id).ToListAsync());
        documentos.Should().ContainSingle().Which.EliminadoEn.Should().BeNull();
    }

    [Theory]
    [InlineData("/api/v1/usuarios")]
    [InlineData("/api/v1/audit")]
    [InlineData("/api/v1/cargos")]
    [InlineData("/api/v1/tipos-documento")]
    public async Task Visor_NoAccedeAUsuariosAuditoriaNiCatalogosDeCarga(string url)
    {
        var visor = await api.VisorAsync();

        (await visor.GetAsync(url)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    /// <summary>Un endpoint nuevo no queda abierto al Visor sin que alguien lo agregue a esta lista.</summary>
    [Fact]
    public void Visor_SoloTieneHabilitadosLosEndpointsDeLectura()
    {
        var habilitados = api.Factory.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .Where(e => e.Metadata.GetMetadata<ControllerActionDescriptor>() is not null)
            .Where(e => e.Metadata.GetOrderedMetadata<IAuthorizeData>()
                .Where(a => a.Roles is not null)
                .All(a => a.Roles!.Split(',').Contains(nameof(RolUsuario.Visor))))
            .Select(e => e.Metadata.GetMetadata<ControllerActionDescriptor>()!)
            .Select(a => $"{a.ControllerName}.{a.ActionName}");

        habilitados.Should().BeEquivalentTo(
            "Auth.Login", "Auth.Logout", "Profesionales.Search", "Profesionales.GetById",
            "Documentos.GetFile", "AreasOperativas.List");
    }

    [Fact]
    public async Task CrearUsuario_ConRolVisor_LoGuarda()
    {
        var resp = await api.Admin.PostAsJsonAsync("/api/v1/usuarios",
            new { nombre = "Nuevo Visor", email = "nuevo.visor@test.com", password = "Test1234", rol = "Visor" });

        resp.StatusCode.Should().Be(HttpStatusCode.Created);
        (await api.EnDbAsync(db => db.Usuarios.SingleAsync(u => u.Email == "nuevo.visor@test.com")))
            .Rol.Should().Be(RolUsuario.Visor);
    }

    [Fact]
    public async Task CrearUsuario_SinRol_Devuelve400YNoCreaUnAdmin()
    {
        var resp = await api.Admin.PostAsJsonAsync("/api/v1/usuarios",
            new { nombre = "Sin Rol", email = "sin.rol@test.com", password = "Test1234" });

        resp.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await api.EnDbAsync(db => db.Usuarios.AnyAsync(u => u.Email == "sin.rol@test.com"))).Should().BeFalse();
    }

    private static MultipartFormDataContent Archivo(string campo, string valor) => new()
    {
        { new ByteArrayContent([0xFF, 0xD8, 0xFF, 0x00]), "archivo", "foto.jpg" },
        { new StringContent(valor), campo }
    };
}
