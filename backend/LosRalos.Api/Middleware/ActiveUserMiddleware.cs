using System.Security.Claims;
using LosRalos.Api.Authorization;
using LosRalos.Application.Interfaces;

namespace LosRalos.Api.Middleware;

/// <summary>
/// Un JWT sigue siendo valido hasta que expira. Este control lo invalida antes si el usuario fue desactivado o si
/// cambio de rol, para que nadie conserve permisos que ya no tiene. Con una password temporal solo deja cambiarla o salir.
/// </summary>
public class ActiveUserMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, IUsuarioRepository usuarioRepo)
    {
        if (context.User.Identity?.IsAuthenticated == true &&
            Guid.TryParse(context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var userId))
        {
            var estado = await usuarioRepo.GetEstadoSesionAsync(userId, context.RequestAborted).ConfigureAwait(false);

            if (estado is null || !context.User.IsInRole(estado.Rol.ToString()))
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                await context.Response.WriteAsJsonAsync(
                    new { type = "Unauthorized", message = "La sesion ya no es valida. Inicie sesion nuevamente." },
                    context.RequestAborted).ConfigureAwait(false);
                return;
            }

            if (estado.DebeCambiarPassword &&
                context.GetEndpoint()?.Metadata.GetMetadata<PermitidoConPasswordTemporalAttribute>() is null)
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                await context.Response.WriteAsJsonAsync(
                    new { type = "PasswordChangeRequired", message = "Tenes que elegir una contrasenia propia para continuar." },
                    context.RequestAborted).ConfigureAwait(false);
                return;
            }
        }

        await next(context).ConfigureAwait(false);
    }
}
