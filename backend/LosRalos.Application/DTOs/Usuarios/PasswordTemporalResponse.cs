namespace LosRalos.Application.DTOs.Usuarios;

/// <summary>Unica vez que la password sale de la API: despues solo queda el hash.</summary>
public class PasswordTemporalResponse
{
    public string PasswordTemporal { get; set; } = string.Empty;
}
