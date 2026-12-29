using FluentAssertions;
using LosRalos.Application.DTOs.Documentos;
using LosRalos.Application.Entities;
using LosRalos.Application.Entities.Enums;
using LosRalos.Application.Exceptions;
using LosRalos.Application.Interfaces;
using LosRalos.Application.Services;
using LosRalos.Application.Settings;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;

namespace LosRalos.Tests.Unit.Services;

public class DocumentoServiceTests
{
    private readonly IDocumentoRepository _documentoRepo = Substitute.For<IDocumentoRepository>();
    private readonly ITipoDocumentoRepository _tipoRepo = Substitute.For<ITipoDocumentoRepository>();
    private readonly IProfesionalRepository _profesionalRepo = Substitute.For<IProfesionalRepository>();
    private readonly IFileStorageService _storage = Substitute.For<IFileStorageService>();
    private readonly IAuditLogRepository _auditRepo = Substitute.For<IAuditLogRepository>();
    private readonly IPdfSplitterService _pdfSplitter = Substitute.For<IPdfSplitterService>();
    private readonly IOptions<StorageSettings> _storageSettings =
        Options.Create(new StorageSettings { MaxLoteFileSizeBytes = 30 * 1024 * 1024 });

    private DocumentoService CrearServicio() => new(
        _documentoRepo, _tipoRepo, _profesionalRepo, _storage, _auditRepo, _pdfSplitter, new UnidadDeTrabajoDirecta(), _storageSettings,
        NullLogger<DocumentoService>.Instance);

    private static readonly Guid UsuarioId = Guid.NewGuid();
    private const string NombreUsuario = "Admin Test";

    private static Profesional ProfesionalActivo(Guid id) => new()
    {
        Id = id,
        Apellido = "Gomez",
        Nombre = "Maria",
        Dni = "12.345.678",
        Cuil = "27-12345678-3",
        FechaNacimiento = new DateOnly(1985, 3, 15),
        Sexo = Sexo.Femenino,
        EstadoCivil = EstadoCivil.Casado,
        Domicilio = "Calle Falsa 123",
        Localidad = "Los Ralos",
        Provincia = "Tucuman",
        Nivel = Nivel.Universitario,
        Planta = Planta.PermanenteEfectivo,
        Tipo = TipoLegajo.Asistencial,
        Activo = true,
        FechaCreacion = DateTime.UtcNow,
        FechaActualizacion = DateTime.UtcNow
    };

    private static TipoDocumento TipoTitulo() => new() { Id = Guid.NewGuid(), Nombre = "Titulo", FechaCreacion = DateTime.UtcNow };

    // --- SubirAsync ---

    [Fact]
    public async Task SubirAsync_ProfesionalNoExiste_LanzaNotFoundException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns((Profesional?)null);

        var act = () => CrearServicio().SubirAsync(
            profesionalId, new MemoryStream(), "foto.jpg", "Titulo", UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<NotFoundException>();
        await _storage.DidNotReceive().GuardarAsync(Arg.Any<Guid>(), Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SubirAsync_TipoDocumentoNombreVacio_LanzaAppValidationException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));

        var act = () => CrearServicio().SubirAsync(
            profesionalId, new MemoryStream(), "foto.jpg", "  ", UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<AppValidationException>();
    }

    [Fact]
    public async Task SubirAsync_DatosValidos_GuardaDocumentoYRegistraAudit()
    {
        var profesionalId = Guid.NewGuid();
        var tipo = TipoTitulo();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        _tipoRepo.GetOrCreateAsync("Titulo", Arg.Any<CancellationToken>()).Returns(tipo);
        _storage.GuardarAsync(profesionalId, Arg.Any<Stream>(), "foto.jpg", Arg.Any<CancellationToken>())
            .Returns(new ArchivoGuardado("carpeta/archivo.jpg", "image/jpeg", 123, "foto.jpg"));

        var result = await CrearServicio().SubirAsync(
            profesionalId, new MemoryStream(), "foto.jpg", "Titulo", UsuarioId, NombreUsuario, "1.2.3.4", CancellationToken.None);

        result.TipoDocumento.Nombre.Should().Be("Titulo");
        result.ContentType.Should().Be("image/jpeg");

        await _documentoRepo.Received(1).AddAsync(
            Arg.Is<Documento>(d => d.ProfesionalId == profesionalId && d.TipoDocumentoId == tipo.Id),
            Arg.Any<CancellationToken>());

        await _auditRepo.Received(1).AddAsync(
            Arg.Is<AuditLog>(a => a.Accion == AccionAudit.SubirDocumento && a.ProfesionalId == profesionalId));
    }

    // --- ObtenerArchivoAsync ---

    [Fact]
    public async Task ObtenerArchivoAsync_DocumentoNoExiste_LanzaNotFoundException()
    {
        var id = Guid.NewGuid();
        _documentoRepo.GetByIdAsync(id, Arg.Any<CancellationToken>()).Returns((Documento?)null);

        var act = () => CrearServicio().ObtenerArchivoAsync(id, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task ObtenerArchivoAsync_Existente_AbreStreamYRegistraAudit()
    {
        var tipo = TipoTitulo();
        var documento = new Documento
        {
            Id = Guid.NewGuid(),
            ProfesionalId = Guid.NewGuid(),
            TipoDocumentoId = tipo.Id,
            TipoDocumento = tipo,
            UrlArchivo = "carpeta/archivo.jpg",
            NombreOriginal = "foto.jpg",
            ContentType = "image/jpeg",
            TamanioBytes = 123,
            FechaCarga = DateTime.UtcNow,
            CargadoPorId = UsuarioId
        };
        _documentoRepo.GetByIdAsync(documento.Id, Arg.Any<CancellationToken>()).Returns(documento);
        _storage.AbrirAsync(documento.UrlArchivo, Arg.Any<CancellationToken>()).Returns(new MemoryStream([1, 2, 3]));

        var result = await CrearServicio().ObtenerArchivoAsync(documento.Id, UsuarioId, NombreUsuario, "1.2.3.4", CancellationToken.None);

        result.ContentType.Should().Be("image/jpeg");
        result.NombreOriginal.Should().Be("foto.jpg");

        await _auditRepo.Received(1).AddAsync(
            Arg.Is<AuditLog>(a => a.Accion == AccionAudit.VerDocumento && a.ProfesionalId == documento.ProfesionalId));
    }

    // --- EliminarAsync ---

    [Fact]
    public async Task EliminarAsync_DocumentoNoExiste_LanzaNotFoundException()
    {
        var id = Guid.NewGuid();
        _documentoRepo.GetByIdAsync(id, Arg.Any<CancellationToken>()).Returns((Documento?)null);

        var act = () => CrearServicio().EliminarAsync(id, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task EliminarAsync_Existente_SoftDeleteBorraArchivoYRegistraAudit()
    {
        var tipo = TipoTitulo();
        var documento = new Documento
        {
            Id = Guid.NewGuid(),
            ProfesionalId = Guid.NewGuid(),
            TipoDocumentoId = tipo.Id,
            TipoDocumento = tipo,
            UrlArchivo = "carpeta/archivo.jpg",
            NombreOriginal = "foto.jpg",
            ContentType = "image/jpeg",
            TamanioBytes = 123,
            FechaCarga = DateTime.UtcNow,
            CargadoPorId = UsuarioId
        };
        _documentoRepo.GetByIdAsync(documento.Id, Arg.Any<CancellationToken>()).Returns(documento);

        await CrearServicio().EliminarAsync(documento.Id, UsuarioId, NombreUsuario, "1.2.3.4", CancellationToken.None);

        documento.EliminadoEn.Should().NotBeNull();
        _storage.Received(1).Eliminar(documento.UrlArchivo);
        await _documentoRepo.Received(1).UpdateAsync(documento, Arg.Any<CancellationToken>());

        await _auditRepo.Received(1).AddAsync(
            Arg.Is<AuditLog>(a =>
                a.Accion == AccionAudit.EliminarDocumento &&
                a.ProfesionalId == documento.ProfesionalId &&
                a.DetalleExtra == "Titulo"));
    }

    // --- ListarTiposAsync ---

    [Fact]
    public async Task ListarTiposAsync_RetornaListaMapeada()
    {
        var tipos = new List<TipoDocumento> { TipoTitulo() };
        _tipoRepo.ListAllAsync(Arg.Any<CancellationToken>()).Returns(tipos);

        var result = await CrearServicio().ListarTiposAsync(CancellationToken.None);

        result.Should().HaveCount(1);
        result[0].Nombre.Should().Be("Titulo");
    }

    // --- SubirLoteAsync ---

    // Bytes con la firma real de un PDF (%PDF) — SubirLoteAsync valida magic bytes
    // antes de pasarle el buffer a la libreria de split.
    private static MemoryStream PdfFalso() => new([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]);

    [Fact]
    public async Task SubirLoteAsync_ProfesionalNoExiste_LanzaNotFoundException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns((Profesional?)null);
        var segmentos = new List<SegmentoDocumentoRequest> { new() { PaginaInicio = 1, PaginaFin = 1, TipoDocumentoNombre = "Titulo" } };

        var act = () => CrearServicio().SubirLoteAsync(
            profesionalId, new MemoryStream(), "legajo.pdf", segmentos, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task SubirLoteAsync_SinSegmentos_LanzaAppValidationException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));

        var act = () => CrearServicio().SubirLoteAsync(
            profesionalId, new MemoryStream(), "legajo.pdf", [], UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<AppValidationException>();
    }

    [Fact]
    public async Task SubirLoteAsync_RangoFueraDeLasPaginasDelPdf_LanzaAppValidationException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        _pdfSplitter.ContarPaginas(Arg.Any<Stream>()).Returns(3);
        var segmentos = new List<SegmentoDocumentoRequest> { new() { PaginaInicio = 2, PaginaFin = 5, TipoDocumentoNombre = "Titulo" } };

        var act = () => CrearServicio().SubirLoteAsync(
            profesionalId, PdfFalso(), "legajo.pdf", segmentos, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<AppValidationException>();
    }

    [Fact]
    public async Task SubirLoteAsync_RangosSuperpuestos_LanzaAppValidationException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        _pdfSplitter.ContarPaginas(Arg.Any<Stream>()).Returns(5);
        var segmentos = new List<SegmentoDocumentoRequest>
        {
            new() { PaginaInicio = 1, PaginaFin = 3, TipoDocumentoNombre = "Titulo" },
            new() { PaginaInicio = 3, PaginaFin = 5, TipoDocumentoNombre = "Dni Frente" },
        };

        var act = () => CrearServicio().SubirLoteAsync(
            profesionalId, PdfFalso(), "legajo.pdf", segmentos, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<AppValidationException>();
    }

    [Fact]
    public async Task SubirLoteAsync_DosSegmentosValidos_CreaDosDocumentosYDosAuditLogs()
    {
        var profesionalId = Guid.NewGuid();
        var tipoTitulo = TipoTitulo();
        var tipoDni = new TipoDocumento { Id = Guid.NewGuid(), Nombre = "Dni Frente", FechaCreacion = DateTime.UtcNow };

        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        _pdfSplitter.ContarPaginas(Arg.Any<Stream>()).Returns(4);
        _pdfSplitter.ExtraerRango(Arg.Any<Stream>(), 1, 2).Returns(new MemoryStream([1]));
        _pdfSplitter.ExtraerRango(Arg.Any<Stream>(), 3, 4).Returns(new MemoryStream([2]));
        _tipoRepo.GetOrCreateAsync("Titulo", Arg.Any<CancellationToken>()).Returns(tipoTitulo);
        _tipoRepo.GetOrCreateAsync("Dni Frente", Arg.Any<CancellationToken>()).Returns(tipoDni);
        _storage.GuardarAsync(profesionalId, Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(new ArchivoGuardado("carpeta/archivo.pdf", "application/pdf", 111, "segmento.pdf"));

        var segmentos = new List<SegmentoDocumentoRequest>
        {
            new() { PaginaInicio = 1, PaginaFin = 2, TipoDocumentoNombre = "Titulo" },
            new() { PaginaInicio = 3, PaginaFin = 4, TipoDocumentoNombre = "Dni Frente" },
        };

        var resultado = await CrearServicio().SubirLoteAsync(
            profesionalId, PdfFalso(), "legajo.pdf", segmentos, UsuarioId, NombreUsuario, "1.2.3.4", CancellationToken.None);

        resultado.Should().HaveCount(2);
        await _documentoRepo.Received(2).AddAsync(Arg.Any<Documento>(), Arg.Any<CancellationToken>());
        await _auditRepo.Received(2).AddAsync(
            Arg.Is<AuditLog>(a => a.Accion == AccionAudit.SubirDocumento && a.ProfesionalId == profesionalId),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SubirLoteAsync_ArchivoNoEsPdf_LanzaAppValidationExceptionSinTocarElSplitter()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        var segmentos = new List<SegmentoDocumentoRequest> { new() { PaginaInicio = 1, PaginaFin = 1, TipoDocumentoNombre = "Titulo" } };

        // Un archivo renombrado a .pdf que en realidad no lo es (aca, bytes arbitrarios).
        var act = () => CrearServicio().SubirLoteAsync(
            profesionalId, new MemoryStream([0x50, 0x4B, 0x03, 0x04, 0x00]), "legajo.pdf", segmentos,
            UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<AppValidationException>();
        _pdfSplitter.DidNotReceive().ContarPaginas(Arg.Any<Stream>());
    }

    [Fact]
    public async Task SubirLoteAsync_ContarPaginasLanzaExcepcionDeLaLibreria_LanzaAppValidationException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        _pdfSplitter.ContarPaginas(Arg.Any<Stream>()).Returns(_ => throw new InvalidOperationException("pdf corrupto"));
        var segmentos = new List<SegmentoDocumentoRequest> { new() { PaginaInicio = 1, PaginaFin = 1, TipoDocumentoNombre = "Titulo" } };

        var act = () => CrearServicio().SubirLoteAsync(
            profesionalId, PdfFalso(), "legajo.pdf", segmentos, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<AppValidationException>();
    }

    [Fact]
    public async Task SubirLoteAsync_ExtraerRangoLanzaExcepcionDeLaLibreria_LanzaAppValidationException()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        _pdfSplitter.ContarPaginas(Arg.Any<Stream>()).Returns(2);
        _pdfSplitter.ExtraerRango(Arg.Any<Stream>(), 1, 2).Returns(_ => throw new InvalidOperationException("pdf protegido"));
        var segmentos = new List<SegmentoDocumentoRequest> { new() { PaginaInicio = 1, PaginaFin = 2, TipoDocumentoNombre = "Titulo" } };

        var act = () => CrearServicio().SubirLoteAsync(
            profesionalId, PdfFalso(), "legajo.pdf", segmentos, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<AppValidationException>();
    }

    // --- Archivos y base de datos consistentes ante fallos ---

    private static readonly ArchivoGuardado Primero = new("carpeta/1.pdf", "application/pdf", 1, "1.pdf");
    private static readonly ArchivoGuardado Segundo = new("carpeta/2.pdf", "application/pdf", 1, "2.pdf");

    private Guid PrepararLoteDeDosSegmentos()
    {
        var profesionalId = Guid.NewGuid();
        _profesionalRepo.GetByIdAsync(profesionalId, Arg.Any<CancellationToken>()).Returns(ProfesionalActivo(profesionalId));
        _pdfSplitter.ContarPaginas(Arg.Any<Stream>()).Returns(2);
        _pdfSplitter.ExtraerRango(Arg.Any<Stream>(), Arg.Any<int>(), Arg.Any<int>()).Returns(_ => new MemoryStream([1]));
        _tipoRepo.GetOrCreateAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(TipoTitulo());
        _storage.GuardarAsync(profesionalId, Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(Primero, Segundo);
        return profesionalId;
    }

    private static List<SegmentoDocumentoRequest> DosSegmentos(string segundoTipo = "Titulo") =>
    [
        new() { PaginaInicio = 1, PaginaFin = 1, TipoDocumentoNombre = "Titulo" },
        new() { PaginaInicio = 2, PaginaFin = 2, TipoDocumentoNombre = segundoTipo }
    ];

    private Task SubirLoteAsync(Guid profesionalId, List<SegmentoDocumentoRequest> segmentos) =>
        CrearServicio().SubirLoteAsync(
            profesionalId, PdfFalso(), "legajo.pdf", segmentos, UsuarioId, NombreUsuario, null, CancellationToken.None);

    [Fact]
    public async Task SubirAsync_FallaElAltaEnLaBase_BorraElArchivoGuardado()
    {
        var profesionalId = PrepararLoteDeDosSegmentos();
        _documentoRepo.AddAsync(Arg.Any<Documento>(), Arg.Any<CancellationToken>())
            .Returns(_ => throw new InvalidOperationException("db"));

        var act = () => CrearServicio().SubirAsync(
            profesionalId, new MemoryStream(), "1.pdf", "Titulo", UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
        _storage.Received(1).Eliminar(Primero.UrlArchivo);
    }

    [Fact]
    public async Task SubirLoteAsync_SegundoSegmentoSinTipo_NoGuardaNada()
    {
        var profesionalId = PrepararLoteDeDosSegmentos();

        var act = () => SubirLoteAsync(profesionalId, DosSegmentos(segundoTipo: " "));

        await act.Should().ThrowAsync<AppValidationException>();
        await _storage.DidNotReceiveWithAnyArgs().GuardarAsync(default, default!, default!, default);
        await _documentoRepo.DidNotReceiveWithAnyArgs().AddAsync(default!, default);
    }

    [Fact]
    public async Task SubirLoteAsync_SegmentoNull_LanzaAppValidationException()
    {
        var profesionalId = PrepararLoteDeDosSegmentos();

        var act = () => SubirLoteAsync(profesionalId, [null!]);

        await act.Should().ThrowAsync<AppValidationException>();
    }

    [Fact]
    public async Task SubirLoteAsync_FallaElSegundoArchivo_BorraElPrimeroYNoCreaDocumentos()
    {
        var profesionalId = PrepararLoteDeDosSegmentos();
        _storage.GuardarAsync(profesionalId, Arg.Any<Stream>(), Arg.Any<string>(), Arg.Any<CancellationToken>())
            .Returns(_ => Primero, _ => throw new AppValidationException("archivo", "muy grande"));

        var act = () => SubirLoteAsync(profesionalId, DosSegmentos());

        await act.Should().ThrowAsync<AppValidationException>();
        _storage.Received(1).Eliminar(Primero.UrlArchivo);
        await _documentoRepo.DidNotReceiveWithAnyArgs().AddAsync(default!, default);
    }

    [Fact]
    public async Task EliminarAsync_FallaLaBase_ConservaElArchivo()
    {
        var documento = new Documento { Id = Guid.NewGuid(), UrlArchivo = "carpeta/archivo.jpg" };
        _documentoRepo.GetByIdAsync(documento.Id, Arg.Any<CancellationToken>()).Returns(documento);
        _documentoRepo.UpdateAsync(documento, Arg.Any<CancellationToken>())
            .Returns(_ => throw new InvalidOperationException("db"));

        var act = () => CrearServicio().EliminarAsync(documento.Id, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
        _storage.DidNotReceiveWithAnyArgs().Eliminar(default!);
    }

    [Fact]
    public async Task EliminarAsync_FallaElBorradoDelArchivo_NoFallaLaOperacion()
    {
        var documento = new Documento { Id = Guid.NewGuid(), UrlArchivo = "carpeta/archivo.jpg" };
        _documentoRepo.GetByIdAsync(documento.Id, Arg.Any<CancellationToken>()).Returns(documento);
        _storage.When(s => s.Eliminar(documento.UrlArchivo)).Do(_ => throw new IOException("en uso"));

        await CrearServicio().EliminarAsync(documento.Id, UsuarioId, NombreUsuario, null, CancellationToken.None);

        documento.EliminadoEn.Should().NotBeNull();
    }

    [Fact]
    public async Task ObtenerArchivoAsync_FallaLaAuditoria_CierraElArchivo()
    {
        var documento = new Documento { Id = Guid.NewGuid(), UrlArchivo = "carpeta/archivo.jpg" };
        var stream = new MemoryStream([1]);
        _documentoRepo.GetByIdAsync(documento.Id, Arg.Any<CancellationToken>()).Returns(documento);
        _storage.AbrirAsync(documento.UrlArchivo, Arg.Any<CancellationToken>()).Returns(stream);
        _auditRepo.AddAsync(Arg.Any<AuditLog>(), Arg.Any<CancellationToken>())
            .Returns(_ => throw new InvalidOperationException("db"));

        var act = () => CrearServicio().ObtenerArchivoAsync(documento.Id, UsuarioId, NombreUsuario, null, CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
        stream.CanRead.Should().BeFalse();
    }
}
