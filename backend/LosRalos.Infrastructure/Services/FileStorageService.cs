using LosRalos.Application.Exceptions;
using LosRalos.Application.Interfaces;
using LosRalos.Application.Settings;
using Microsoft.Extensions.Options;

namespace LosRalos.Infrastructure.Services;

public class FileStorageService(IOptions<StorageSettings> settings) : IFileStorageService
{
    private record TipoPermitido(string ContentType, string Extension, byte[] MagicBytes);

    private static readonly TipoPermitido[] TiposPermitidos =
    [
        new("image/jpeg", ".jpg", [0xFF, 0xD8, 0xFF]),
        new("image/png", ".png", [0x89, 0x50, 0x4E, 0x47]),
        new("application/pdf", ".pdf", [0x25, 0x50, 0x44, 0x46])
    ];

    private const int TamanioBuffer = 81920;

    private string BasePath => settings.Value.BasePath;

    public async Task<ArchivoGuardado> GuardarAsync(Guid profesionalId, Stream contenido, string nombreOriginal, CancellationToken ct)
    {
        await using var limited = new LimitedStream(contenido, settings.Value.MaxFileSizeBytes);

        using var buffer = new MemoryStream();
        try
        {
            await limited.CopyToAsync(buffer, ct).ConfigureAwait(false);
        }
        catch (ArchivoDemasiadoGrandeException)
        {
            throw new AppValidationException("archivo",
                $"El archivo supera el tamanio maximo permitido de {settings.Value.MaxFileSizeBytes / (1024 * 1024)} MB.");
        }

        var tipo = DetectarTipo(buffer.GetBuffer().AsSpan(0, (int)buffer.Length))
            ?? throw new AppValidationException("archivo", "Tipo de archivo no permitido. Solo se aceptan JPG, PNG y PDF.");

        var carpetaProfesional = Path.Combine(BasePath, profesionalId.ToString());
        Directory.CreateDirectory(carpetaProfesional);

        var nombreArchivo = $"{Guid.NewGuid()}{tipo.Extension}";
        var pathFisico = Path.Combine(carpetaProfesional, nombreArchivo);

        try
        {
            await using var destino = new FileStream(
                pathFisico, FileMode.CreateNew, FileAccess.Write, FileShare.None, TamanioBuffer, FileOptions.Asynchronous);
            buffer.Position = 0;
            await buffer.CopyToAsync(destino, ct).ConfigureAwait(false);
        }
        catch
        {
            // Disco lleno o request cancelado: no dejar un archivo a medio escribir.
            File.Delete(pathFisico);
            throw;
        }

        var urlArchivo = Path.Combine(profesionalId.ToString(), nombreArchivo).Replace('\\', '/');

        return new ArchivoGuardado(urlArchivo, tipo.ContentType, buffer.Length, SanitizarNombre(nombreOriginal));
    }

    /// <summary>Devuelve el archivo sin cargarlo en memoria. Quien lo recibe es responsable de cerrarlo.</summary>
    public Task<Stream> AbrirAsync(string urlArchivo, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        var pathResuelto = ResolverPathSeguro(urlArchivo);
        try
        {
            return Task.FromResult<Stream>(new FileStream(
                pathResuelto, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete, TamanioBuffer,
                FileOptions.Asynchronous | FileOptions.SequentialScan));
        }
        catch (Exception ex) when (ex is FileNotFoundException or DirectoryNotFoundException)
        {
            throw new NotFoundException("El archivo del documento no esta disponible");
        }
    }

    public void Eliminar(string urlArchivo)
    {
        var pathResuelto = ResolverPathSeguro(urlArchivo);
        if (File.Exists(pathResuelto))
            File.Delete(pathResuelto);
    }

    private string ResolverPathSeguro(string urlArchivo)
    {
        // Con el separador final, "/app/uploads-otra" no pasa por estar dentro de "/app/uploads".
        var baseCompleto = Path.TrimEndingDirectorySeparator(Path.GetFullPath(BasePath)) + Path.DirectorySeparatorChar;
        var pathResuelto = Path.GetFullPath(Path.Combine(BasePath, urlArchivo));

        if (!pathResuelto.StartsWith(baseCompleto, StringComparison.Ordinal))
            throw new AppValidationException("urlArchivo", "Ruta de archivo invalida.");

        return pathResuelto;
    }

    private static TipoPermitido? DetectarTipo(ReadOnlySpan<byte> contenido)
    {
        foreach (var tipo in TiposPermitidos)
            if (contenido.StartsWith(tipo.MagicBytes))
                return tipo;

        return null;
    }

    private static string SanitizarNombre(string nombreOriginal)
    {
        var limpio = new string(nombreOriginal.Where(c => !char.IsControl(c)).ToArray());
        return limpio.Length > 255 ? limpio[..255] : limpio;
    }
}
