namespace LosRalos.Application.Common;

public static class Paginacion
{
    public const int MaximoPorPagina = 100;

    /// <summary>Acota el tamanio de pagina pedido por el cliente al rango permitido.</summary>
    public static int Acotar(int porPagina) => Math.Clamp(porPagina, 1, MaximoPorPagina);
}
