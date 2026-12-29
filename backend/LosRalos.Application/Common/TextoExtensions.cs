namespace LosRalos.Application.Common;

public static class TextoExtensions
{
    /// <summary>Forma canonica en la que se guardan y comparan los emails de usuario.</summary>
    public static string NormalizarEmail(this string email) => email.Trim().ToLowerInvariant();

    public static string Mayusculas(this string texto) => texto.Trim().ToUpperInvariant();

    /// <summary>Un opcional en blanco equivale a "sin dato": se guarda null, no una cadena vacia.</summary>
    public static string? NuloSiVacio(this string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}
