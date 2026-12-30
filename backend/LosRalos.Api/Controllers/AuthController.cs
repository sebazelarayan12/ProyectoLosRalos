using LosRalos.Api.Authorization;
using LosRalos.Application.DTOs.Auth;
using LosRalos.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LosRalos.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(IAuthService authService) : ApiControllerBase
{
    /// <summary>Autentica un usuario y retorna un JWT.</summary>
    [HttpPost("login")]
    [PermitidoConPasswordTemporal]
    [EnableRateLimiting("LoginRateLimit")]
    [ProducesResponseType<LoginResponse>(200)]
    [ProducesResponseType(401)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var response = await authService.LoginAsync(request, Ip, ct).ConfigureAwait(false);
        return Ok(response);
    }

    /// <summary>El usuario autenticado elige una password propia.</summary>
    [HttpPost("cambiar-password")]
    [Authorize]
    [PermitidoConPasswordTemporal]
    [EnableRateLimiting("CambiarPasswordRateLimit")]
    [ProducesResponseType(204)]
    [ProducesResponseType(400)]
    public async Task<IActionResult> CambiarPassword([FromBody] CambiarPasswordRequest request, CancellationToken ct)
    {
        await authService.CambiarPasswordAsync(request, UsuarioId, NombreUsuario, Ip, ct).ConfigureAwait(false);
        return NoContent();
    }

    /// <summary>Registra el logout del usuario autenticado.</summary>
    [HttpPost("logout")]
    [PermitidoConPasswordTemporal]
    [Authorize]
    [ProducesResponseType(204)]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await authService.LogoutAsync(UsuarioId, NombreUsuario, Ip, ct).ConfigureAwait(false);
        return NoContent();
    }
}
