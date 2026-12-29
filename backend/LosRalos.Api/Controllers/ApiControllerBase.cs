using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace LosRalos.Api.Controllers;

/// <summary>Datos de quien hace el request, que los services necesitan para la auditoria.</summary>
public abstract class ApiControllerBase : ControllerBase
{
    protected Guid UsuarioId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    protected string NombreUsuario => User.FindFirstValue("nombre") ?? string.Empty;
    protected string? Ip => HttpContext.Connection.RemoteIpAddress?.ToString();
}
