using System.ComponentModel.DataAnnotations;

namespace LosRalos.Application.DTOs.Auth;

public class CambiarPasswordRequest
{
    [Required(ErrorMessage = "La contrasenia actual es obligatoria")]
    public string PasswordActual { get; set; } = string.Empty;

    // Mismas reglas que muestra la web (features/auth/lib/requisitosPassword.ts). BCrypt ignora lo que pasa de 72 bytes.
    [Required(ErrorMessage = "La contrasenia nueva es obligatoria")]
    [MaxLength(72, ErrorMessage = "La contrasenia puede tener hasta 72 caracteres")]
    [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$",
        ErrorMessage = "La contrasenia debe tener minimo 8 caracteres, una mayuscula, una minuscula y un numero")]
    public string PasswordNueva { get; set; } = string.Empty;
}
