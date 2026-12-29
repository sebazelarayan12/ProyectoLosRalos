using LosRalos.Application.Common;
using LosRalos.Application.DTOs.Documentos;
using LosRalos.Application.Entities;
using LosRalos.Application.Entities.Enums;
using LosRalos.Application.Exceptions;
using LosRalos.Application.Interfaces;
using LosRalos.Application.Settings;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace LosRalos.Application.Services;

public class DocumentoService(
    IDocumentoRepository documentoRepo,
    ITipoDocumentoRepository tipoRepo,
    IProfesionalRepository profesionalRepo,
    IFileStorageService storage,
    IAuditLogRepository auditRepo,
    IPdfSplitterService pdfSplitter,
    IUnidadDeTrabajo unidadDeTrabajo,
    IOptions<StorageSettings> storageSettings,
    ILogger<DocumentoService> logger) : IDocumentoService
{
    public async Task<DocumentoResponse> SubirAsync(
        Guid profesionalId, Stream archivo, string nombreOriginal, string tipoDocumentoNombre,
        Guid usuarioId, string nombreUsuario, string? ip, CancellationToken ct)
    {
        _ = await profesionalRepo.GetByIdAsync(profesionalId, ct).ConfigureAwait(false)
            ?? throw new NotFoundException("Profesional no encontrado");

        var documentos = await GuardarTodosAsync(
            profesionalId, [new ArchivoPorGuardar(() => archivo, nombreOriginal, tipoDocumentoNombre)],
            usuarioId, nombreUsuario, ip, ct).ConfigureAwait(false);

        return documentos[0].ToResponse();
    }

    public async Task<List<DocumentoResponse>> SubirLoteAsync(
        Guid profesionalId, Stream archivo, string nombreOriginal, List<SegmentoDocumentoRequest> segmentos,
        Guid usuarioId, string nombreUsuario, string? ip, CancellationToken ct)
    {
        _ = await profesionalRepo.GetByIdAsync(profesionalId, ct).ConfigureAwait(false)
            ?? throw new NotFoundException("Profesional no encontrado");

        if (segmentos.Count == 0)
            throw new AppValidationException("segmentos", "Debe definir al menos un segmento");

        // Llegan de un JSON del cliente: "[null]" es una lista valida para el deserializador.
        if (segmentos.Any(s => s is null))
            throw new AppValidationException("segmentos", "El formato de los segmentos es invalido");

        using var buffer = new MemoryStream();
        await archivo.CopyToAsync(buffer, ct).ConfigureAwait(false);
        if (buffer.Length > storageSettings.Value.MaxLoteFileSizeBytes)
            throw new AppValidationException("archivo", "El archivo combinado supera el tamanio maximo permitido.");
        buffer.Position = 0;

        if (!EsPdf(buffer))
            throw new AppValidationException("archivo", "El archivo no es un PDF valido.");

        var totalPaginas = EjecutarPdf(() => pdfSplitter.ContarPaginas(buffer));
        var ordenados = segmentos.OrderBy(s => s.PaginaInicio).ToList();

        for (var i = 0; i < ordenados.Count; i++)
        {
            var segmento = ordenados[i];
            if (segmento.PaginaInicio < 1 || segmento.PaginaFin < segmento.PaginaInicio || segmento.PaginaFin > totalPaginas)
                throw new AppValidationException(
                    "segmentos", $"Rango de paginas invalido: {segmento.PaginaInicio}-{segmento.PaginaFin}");

            if (i > 0 && segmento.PaginaInicio <= ordenados[i - 1].PaginaFin)
                throw new AppValidationException("segmentos", "Los rangos de paginas no pueden superponerse");
        }

        var nombreBase = Path.GetFileNameWithoutExtension(nombreOriginal);
        var archivos = ordenados.Select(s => new ArchivoPorGuardar(
            () => EjecutarPdf(() => pdfSplitter.ExtraerRango(buffer, s.PaginaInicio, s.PaginaFin)),
            $"{nombreBase}_p{s.PaginaInicio}-{s.PaginaFin}.pdf",
            s.TipoDocumentoNombre)).ToList();

        var documentos = await GuardarTodosAsync(profesionalId, archivos, usuarioId, nombreUsuario, ip, ct)
            .ConfigureAwait(false);

        return documentos.Select(d => d.ToResponse()).ToList();
    }

    private static readonly byte[] MagicBytesPdf = [0x25, 0x50, 0x44, 0x46];

    private static bool EsPdf(MemoryStream buffer)
    {
        var bytes = buffer.GetBuffer();
        return buffer.Length >= MagicBytesPdf.Length &&
               bytes.AsSpan(0, MagicBytesPdf.Length).SequenceEqual(MagicBytesPdf);
    }

    // Cualquier fallo de la libreria de PDF (archivo truncado, protegido con contrasenia,
    // estructura corrupta) es un error de input del usuario, no un error del servidor.
    private static T EjecutarPdf<T>(Func<T> operacion)
    {
        try
        {
            return operacion();
        }
        catch (Exception ex) when (ex is not AppValidationException and not OperationCanceledException)
        {
            throw new AppValidationException(
                "archivo", "El PDF no se pudo procesar; puede estar danado o protegido con contrasenia.");
        }
    }

    /// <param name="Abrir">Se invoca recien al guardar, para tener un solo segmento en memoria por vez.</param>
    private sealed record ArchivoPorGuardar(Func<Stream> Abrir, string Nombre, string TipoDocumentoNombre);

    /// <summary>
    /// Guarda todos los archivos o ninguno: si algo falla se revierte la base y se borran los archivos ya escritos.
    /// </summary>
    private async Task<List<Documento>> GuardarTodosAsync(
        Guid profesionalId, IReadOnlyList<ArchivoPorGuardar> archivos,
        Guid usuarioId, string nombreUsuario, string? ip, CancellationToken ct)
    {
        if (archivos.Any(a => string.IsNullOrWhiteSpace(a.TipoDocumentoNombre)))
            throw new AppValidationException("tipoDocumentoNombre", "El tipo de documento es requerido");

        var documentos = new List<Documento>(archivos.Count);
        try
        {
            foreach (var archivo in archivos)
            {
                await using var contenido = archivo.Abrir();
                var guardado = await storage.GuardarAsync(profesionalId, contenido, archivo.Nombre, ct).ConfigureAwait(false);

                documentos.Add(new Documento
                {
                    Id = Guid.NewGuid(),
                    ProfesionalId = profesionalId,
                    UrlArchivo = guardado.UrlArchivo,
                    NombreOriginal = guardado.NombreOriginalSanitizado,
                    ContentType = guardado.ContentType,
                    TamanioBytes = guardado.TamanioBytes,
                    FechaCarga = DateTime.UtcNow,
                    CargadoPorId = usuarioId
                });
            }

            // Fuera de la transaccion: el get-or-create se recupera de un duplicado concurrente, y en Postgres
            // ese error invalidaria la transaccion entera.
            for (var i = 0; i < archivos.Count; i++)
            {
                var tipo = await tipoRepo.GetOrCreateAsync(archivos[i].TipoDocumentoNombre, ct).ConfigureAwait(false);
                documentos[i].TipoDocumento = tipo;
                documentos[i].TipoDocumentoId = tipo.Id;
            }

            await unidadDeTrabajo.EnTransaccionAsync(async token =>
            {
                foreach (var documento in documentos)
                {
                    await documentoRepo.AddAsync(documento, token).ConfigureAwait(false);
                    await auditRepo.RegistrarAsync(
                        AccionAudit.SubirDocumento, usuarioId, nombreUsuario, ip, profesionalId,
                        $"{documento.TipoDocumento!.Nombre}, {documento.TamanioBytes} bytes", token).ConfigureAwait(false);
                }
            }, ct).ConfigureAwait(false);
        }
        catch
        {
            foreach (var documento in documentos)
                EliminarArchivo(documento);
            throw;
        }

        foreach (var documento in documentos)
            logger.LogInformation("Documento {DocumentoId} subido para profesional {ProfesionalId} por {UsuarioId}",
                documento.Id, profesionalId, usuarioId);

        return documentos;
    }

    // Un archivo que no se pudo borrar es basura en disco, no un error para el usuario: se deja asentado en el log.
    private void EliminarArchivo(Documento documento)
    {
        try
        {
            storage.Eliminar(documento.UrlArchivo);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            logger.LogWarning(ex, "No se pudo borrar el archivo del documento {DocumentoId}", documento.Id);
        }
    }

    public async Task<ArchivoDescarga> ObtenerArchivoAsync(
        Guid documentoId, Guid usuarioId, string nombreUsuario, string? ip, CancellationToken ct)
    {
        var documento = await documentoRepo.GetByIdAsync(documentoId, ct).ConfigureAwait(false)
            ?? throw new NotFoundException("Documento no encontrado");

        var stream = await storage.AbrirAsync(documento.UrlArchivo, ct).ConfigureAwait(false);

        try
        {
            await auditRepo.RegistrarAsync(
                AccionAudit.VerDocumento, usuarioId, nombreUsuario, ip, documento.ProfesionalId,
                documento.TipoDocumento?.Nombre, ct).ConfigureAwait(false);
        }
        catch
        {
            await stream.DisposeAsync().ConfigureAwait(false);
            throw;
        }

        logger.LogInformation("Documento {DocumentoId} visto por {UsuarioId}", documentoId, usuarioId);

        return new ArchivoDescarga(stream, documento.ContentType, documento.NombreOriginal);
    }

    public async Task EliminarAsync(Guid documentoId, Guid usuarioId, string nombreUsuario, string? ip, CancellationToken ct)
    {
        var documento = await documentoRepo.GetByIdAsync(documentoId, ct).ConfigureAwait(false)
            ?? throw new NotFoundException("Documento no encontrado");

        documento.EliminadoEn = DateTime.UtcNow;

        await unidadDeTrabajo.EnTransaccionAsync(async token =>
        {
            await documentoRepo.UpdateAsync(documento, token).ConfigureAwait(false);
            await auditRepo.RegistrarAsync(
                AccionAudit.EliminarDocumento, usuarioId, nombreUsuario, ip, documento.ProfesionalId,
                documento.TipoDocumento?.Nombre, token).ConfigureAwait(false);
        }, ct).ConfigureAwait(false);

        // Recien con la baja confirmada: al reves, un fallo de la base dejaria un documento activo sin archivo.
        EliminarArchivo(documento);

        logger.LogInformation("Documento {DocumentoId} eliminado por {UsuarioId}", documentoId, usuarioId);
    }

    public async Task<List<TipoDocumentoResponse>> ListarTiposAsync(CancellationToken ct)
    {
        var tipos = await tipoRepo.ListAllAsync(ct).ConfigureAwait(false);
        return tipos.Select(t => t.ToResponse()).ToList();
    }
}
