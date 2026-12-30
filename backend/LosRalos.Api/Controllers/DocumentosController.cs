using LosRalos.Api.Authorization;
using LosRalos.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LosRalos.Api.Controllers;

[ApiController]
[Route("api/v1/documentos")]
[Authorize]
public class DocumentosController(IDocumentoService service) : ApiControllerBase
{
    [HttpGet("{id:guid}/file")]
    [Authorize(Roles = Permisos.Lectura)]
    [ProducesResponseType(200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> GetFile(Guid id, [FromQuery] bool download, CancellationToken ct)
    {
        var archivo = await service.ObtenerArchivoAsync(id, UsuarioId, NombreUsuario, Ip, ct).ConfigureAwait(false);

        var disposition = download ? "attachment" : "inline";
        var encodedName = Uri.EscapeDataString(archivo.NombreOriginal);
        Response.Headers.ContentDisposition = $"{disposition}; filename*=UTF-8''{encodedName}";

        return File(archivo.Stream, archivo.ContentType);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = Permisos.Escritura)]
    [ProducesResponseType(204)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await service.EliminarAsync(id, UsuarioId, NombreUsuario, Ip, ct).ConfigureAwait(false);
        return NoContent();
    }
}
