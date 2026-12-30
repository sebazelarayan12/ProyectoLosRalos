namespace LosRalos.Application.DTOs.Usuarios;

/// <summary>Usuario recien creado, con la password temporal que solo se informa en esta respuesta.</summary>
public class UsuarioCreadoResponse : UsuarioResponse
{
    public string PasswordTemporal { get; set; } = string.Empty;
}
