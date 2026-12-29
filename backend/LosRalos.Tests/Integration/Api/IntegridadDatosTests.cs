using LosRalos.Application.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using LosRalos.Application.DTOs.Profesionales;
using LosRalos.Application.Entities;
using LosRalos.Application.Entities.Enums;
using LosRalos.Application.Interfaces;
using LosRalos.Tests.Integration.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LosRalos.Tests.Integration.Api;

public class IntegridadDatosTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    // --- porPagina fuera de rango ---

    [Theory]
    [InlineData("profesionales", 0, 1)]
    [InlineData("profesionales", -5, 1)]
    [InlineData("profesionales", 100000, 100)]
    [InlineData("usuarios", 0, 1)]
    [InlineData("audit", 0, 1)]
    public async Task Listados_PorPaginaFueraDeRango_SeAcotaSinFallar(string recurso, int pedido, int esperado)
    {
        await api.CrearProfesionalAsync();

        var resp = await api.Admin.GetAsync($"/api/v1/{recurso}?porPagina={pedido}");

        resp.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await resp.Content.ReadFromJsonAsync<JsonElement>();
        body.GetProperty("porPagina").GetInt32().Should().Be(esperado);
    }

    // --- PATCH: null explicito borra, ausente no cambia ---

    [Fact]
    public async Task Update_OpcionalesEnNull_SeBorran()
    {
        var original = await api.CrearProfesionalAsync();

        var resp = await api.Admin.PatchAsJsonAsync($"/api/v1/profesionales/{original.Id}", new
        {
            cuil = (string?)null,
            estadoCivil = (string?)null,
            domicilio = (string?)null,
            telefono = (string?)null,
            email = (string?)null,
            nivel = (string?)null,
            planta = (string?)null,
            tipo = (string?)null,
            fechaIngreso = (string?)null
        });

        resp.StatusCode.Should().Be(HttpStatusCode.OK);
        var actual = await api.Admin.GetFromJsonAsync<ProfesionalDetalleResponse>($"/api/v1/profesionales/{original.Id}");
        actual!.Cuil.Should().BeNull();
        actual.EstadoCivil.Should().BeNull();
        actual.Domicilio.Should().BeNull();
        actual.Telefono.Should().BeNull();
        actual.Email.Should().BeNull();
        actual.Nivel.Should().BeNull();
        actual.Planta.Should().BeNull();
        actual.Tipo.Should().BeNull();
        actual.FechaIngreso.Should().BeNull();
        actual.Apellido.Should().Be(original.Apellido);
    }

    [Fact]
    public async Task Update_CamposAusentes_NoCambian()
    {
        var original = await api.CrearProfesionalAsync();

        await api.Admin.PatchAsJsonAsync($"/api/v1/profesionales/{original.Id}", new { barrio = "Centro" });

        var actual = await api.Admin.GetFromJsonAsync<ProfesionalDetalleResponse>($"/api/v1/profesionales/{original.Id}");
        actual!.Barrio.Should().Be("CENTRO");
        actual.Should().BeEquivalentTo(original, o => o
            .Excluding(p => p.Barrio).Excluding(p => p.FechaActualizacion).Excluding(p => p.FechaCreacion));
    }

    [Fact]
    public async Task Update_RequeridoEnBlanco_Retorna400()
    {
        var original = await api.CrearProfesionalAsync();

        var resp = await api.Admin.PatchAsJsonAsync($"/api/v1/profesionales/{original.Id}", new { apellido = "  " });

        resp.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_CuilEnBlanco_SeGuardaComoNullYNoChocaConOtro()
    {
        var primero = api.NuevoProfesional();
        var segundo = api.NuevoProfesional();
        primero.Cuil = segundo.Cuil = "";

        (await api.Admin.PostAsJsonAsync("/api/v1/profesionales", primero)).StatusCode.Should().Be(HttpStatusCode.Created);
        (await api.Admin.PostAsJsonAsync("/api/v1/profesionales", segundo)).StatusCode.Should().Be(HttpStatusCode.Created);
    }

    // --- Edicion con documentos ---

    [Fact]
    public async Task Update_ConDosDocumentosDelMismoTipoYCargoNuevo_ConservaDocumentos()
    {
        var original = await api.CrearProfesionalAsync();
        await api.SubirDocumentoAsync(original.Id);
        await api.SubirDocumentoAsync(original.Id);

        var resp = await api.Admin.PatchAsJsonAsync(
            $"/api/v1/profesionales/{original.Id}", new { cargo = "Cargo Nuevo", areaOperativa = "Los Ralos" });

        resp.StatusCode.Should().Be(HttpStatusCode.OK);
        var actual = await api.Admin.GetFromJsonAsync<ProfesionalDetalleResponse>($"/api/v1/profesionales/{original.Id}");
        actual!.Cargo.Should().Be("CARGO NUEVO");
        actual.Documentos.Should().HaveCount(2);
    }

    [Fact]
    public async Task Update_DocumentoEliminadoDespuesDeLeer_NoLoRestaura()
    {
        var original = await api.CrearProfesionalAsync();
        var documentoId = await api.SubirDocumentoAsync(original.Id);

        await using var scope = api.Factory.Services.CreateAsyncScope();
        var repo = scope.ServiceProvider.GetRequiredService<IProfesionalRepository>();
        var profesional = await repo.GetByIdAsync(original.Id, CancellationToken.None);

        (await api.Admin.DeleteAsync($"/api/v1/documentos/{documentoId}")).EnsureSuccessStatusCode();
        profesional!.Barrio = "OTRO";
        await repo.UpdateAsync(profesional, CancellationToken.None);

        var documento = await api.EnDbAsync(db => db.Documentos.AsNoTracking().SingleAsync(d => d.Id == documentoId));
        documento.EliminadoEn.Should().NotBeNull();
    }

    // --- Eliminacion definitiva ---

    [Fact]
    public async Task EliminarDefinitivo_ConDocumentosYaEliminados_Retorna204()
    {
        var profesional = await api.CrearProfesionalAsync();
        var documentoId = await api.SubirDocumentoAsync(profesional.Id);
        (await api.Admin.DeleteAsync($"/api/v1/documentos/{documentoId}")).EnsureSuccessStatusCode();

        var resp = await api.Admin.DeleteAsync($"/api/v1/profesionales/{profesional.Id}/definitivo");

        resp.StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await api.EnDbAsync(db => db.Profesionales.AnyAsync(p => p.Id == profesional.Id))).Should().BeFalse();
        (await api.EnDbAsync(db => db.AuditLogs.CountAsync(a =>
            a.ProfesionalId == profesional.Id && a.Accion == AccionAudit.EliminarProfesionalDefinitivo))).Should().Be(1);
    }

    [Fact]
    public async Task EnTransaccion_FallaDespuesDeEscribir_RevierteTodo()
    {
        var profesional = await api.CrearProfesionalAsync();
        await using var scope = api.Factory.Services.CreateAsyncScope();
        var unidadDeTrabajo = scope.ServiceProvider.GetRequiredService<IUnidadDeTrabajo>();
        var auditRepo = scope.ServiceProvider.GetRequiredService<IAuditLogRepository>();
        var profesionalRepo = scope.ServiceProvider.GetRequiredService<IProfesionalRepository>();
        var entidad = await profesionalRepo.GetByIdAsync(profesional.Id, CancellationToken.None);

        var accion = () => unidadDeTrabajo.EnTransaccionAsync(async ct =>
        {
            await profesionalRepo.DeleteAsync(entidad!, ct);
            await auditRepo.RegistrarAsync(
                AccionAudit.EliminarProfesionalDefinitivo, api.AdminId, "Admin Test", null, profesional.Id, ct: ct);
            throw new InvalidOperationException("falla simulada");
        }, CancellationToken.None);

        await accion.Should().ThrowAsync<InvalidOperationException>();
        (await api.EnDbAsync(db => db.Profesionales.AnyAsync(p => p.Id == profesional.Id))).Should().BeTrue();
        (await api.EnDbAsync(db => db.AuditLogs.AnyAsync(a =>
            a.ProfesionalId == profesional.Id && a.Accion == AccionAudit.EliminarProfesionalDefinitivo))).Should().BeFalse();
    }

    // --- Email de usuario ---

    [Fact]
    public async Task UpdateUsuario_EmailRepetidoConMayusculas_Retorna409()
    {
        var resp = await api.Admin.PatchAsJsonAsync(
            $"/api/v1/usuarios/{api.AdministrativoId}", new { email = " ADMIN@test.com ".Trim() });

        resp.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    // --- Catalogos: alta concurrente ---

    [Fact]
    public async Task Create_MismoCargoNuevoEnParalelo_TodosSeCrean()
    {
        var respuestas = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ =>
        {
            var request = api.NuevoProfesional();
            request.Cargo = "Cargo Concurrente";
            return api.Admin.PostAsJsonAsync("/api/v1/profesionales", request);
        }));

        respuestas.Should().OnlyContain(r => r.StatusCode == HttpStatusCode.Created);
        (await api.EnDbAsync(db => db.Cargos.CountAsync(c => c.Nombre == "CARGO CONCURRENTE"))).Should().Be(1);
    }

    // --- Busqueda y paginacion ---

    [Fact]
    public async Task Search_ComodinDeLike_SeBuscaLiteral()
    {
        await api.CrearProfesionalAsync();

        var body = await api.Admin.GetFromJsonAsync<JsonElement>("/api/v1/profesionales?busqueda=%25");

        body.GetProperty("items").GetArrayLength().Should().Be(0);
    }

    [Theory]
    [InlineData("ApellidoAsc")]
    [InlineData("ApellidoDesc")]
    public async Task Search_MismoApellidoYFechaDeCreacion_NoSalteaFilas(string orden)
    {
        var apellido = "EMPATE" + orden.ToUpperInvariant();
        var ids = new List<Guid>();
        for (var i = 0; i < 3; i++) ids.Add((await api.CrearProfesionalAsync(apellido)).Id);
        var fecha = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        await api.EnDbAsync(db => db.Profesionales.Where(p => p.Apellido == apellido)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.FechaCreacion, fecha)));

        var vistos = await RecorrerAsync($"/api/v1/profesionales?busqueda={apellido}&ordenarPor={orden}&porPagina=1");

        vistos.Should().BeEquivalentTo(ids);
    }

    [Fact]
    public async Task Audit_MismoTimestamp_NoSalteaFilas()
    {
        var profesionalId = Guid.NewGuid();
        var ids = await InsertarAuditoriaAsync(profesionalId, 3, new DateTime(2026, 1, 1, 12, 0, 0, DateTimeKind.Utc));

        var vistos = await RecorrerAsync($"/api/v1/audit?profesionalId={profesionalId}&porPagina=1");

        vistos.Should().BeEquivalentTo(ids);
    }

    [Theory]
    [InlineData("2026-03-10", 1)]
    [InlineData("2026-03-11", 0)]
    public async Task Audit_FiltroPorFecha_UsaElDiaDeArgentina(string dia, int esperados)
    {
        // 02:00 UTC del 11/03 son las 23:00 del 10/03 en Argentina: es la fecha que muestra la pantalla.
        var profesionalId = Guid.NewGuid();
        await InsertarAuditoriaAsync(profesionalId, 1, new DateTime(2026, 3, 11, 2, 0, 0, DateTimeKind.Utc));

        var body = await api.Admin.GetFromJsonAsync<JsonElement>(
            $"/api/v1/audit?profesionalId={profesionalId}&desde={dia}&hasta={dia}");

        body.GetProperty("items").GetArrayLength().Should().Be(esperados);
    }

    private async Task<List<Guid>> InsertarAuditoriaAsync(Guid profesionalId, int cantidad, DateTime timestamp)
    {
        var entradas = Enumerable.Range(0, cantidad).Select(_ => new AuditLog
        {
            Id = Guid.NewGuid(),
            Accion = AccionAudit.VerLegajo,
            ProfesionalId = profesionalId,
            Timestamp = timestamp
        }).ToList();
        await api.EnDbAsync(async db =>
        {
            db.AuditLogs.AddRange(entradas);
            await db.SaveChangesAsync();
        });
        return entradas.Select(e => e.Id).ToList();
    }

    private async Task<List<Guid>> RecorrerAsync(string url)
    {
        var vistos = new List<Guid>();
        string? cursor = null;
        do
        {
            var pagina = await api.Admin.GetFromJsonAsync<JsonElement>(
                cursor is null ? url : $"{url}&cursor={Uri.EscapeDataString(cursor)}");
            vistos.AddRange(pagina.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("id").GetGuid()));
            cursor = pagina.GetProperty("cursor").GetString();
        } while (cursor is not null && vistos.Count < 20);
        return vistos;
    }
}
