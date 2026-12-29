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
    [EnableRateLimiting("LoginRateLimit")]
    [ProducesResponseType<LoginResponse>(200)]
    [ProducesResponseType(401)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var response = await authService.LoginAsync(request, Ip, ct).ConfigureAwait(false);
        return Ok(response);
    }

    /// <summary>Registra el logout del usuario autenticado.</summary>
    [HttpPost("logout")]
    [Authorize]
    [ProducesResponseType(204)]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await authService.LogoutAsync(UsuarioId, NombreUsuario, Ip, ct).ConfigureAwait(false);
        return NoContent();
    }
}
