using LosRalos.Application.Entities.Enums;

namespace LosRalos.Application.Entities;

public class Usuario
{
    public Guid Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    /// <summary>La password la genero el sistema: hasta que la persona elija la suya no puede usar la API.</summary>
    public bool DebeCambiarPassword { get; set; }
    public RolUsuario Rol { get; set; }
    public bool Activo { get; set; } = true;
    public DateTime FechaCreacion { get; set; }
    public DateTime FechaActualizacion { get; set; }
    public DateTime? UltimoAcceso { get; set; }
}
