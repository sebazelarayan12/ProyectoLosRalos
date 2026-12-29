using System.Text.Json;

namespace LosRalos.Infrastructure.Persistence.Paginacion;

/// <summary>Cursores opacos para el cliente: base64 de un JSON con las claves del ultimo item.</summary>
internal static class CursorCodec
{
    public static string Codificar<T>(T claves) where T : class
        => Convert.ToBase64String(JsonSerializer.SerializeToUtf8Bytes(claves));

    /// <summary>Un cursor ausente o corrupto equivale a pedir la primera pagina.</summary>
    public static T? Decodificar<T>(string? cursor) where T : class
    {
        if (string.IsNullOrEmpty(cursor)) return null;
        try
        {
            return JsonSerializer.Deserialize<T>(Convert.FromBase64String(cursor));
        }
        catch (Exception ex) when (ex is FormatException or JsonException)
        {
            return null;
        }
    }

    /// <summary>
    /// Recibe hasta <paramref name="porPagina"/> + 1 items: el sobrante solo indica que hay otra pagina.
    /// </summary>
    public static (List<T> Items, string? NextCursor) CortarPagina<T, TClaves>(
        List<T> items, int porPagina, Func<T, TClaves> claves) where TClaves : class
    {
        if (items.Count <= porPagina) return (items, null);

        items.RemoveRange(porPagina, items.Count - porPagina);
        return (items, Codificar(claves(items[^1])));
    }
}
