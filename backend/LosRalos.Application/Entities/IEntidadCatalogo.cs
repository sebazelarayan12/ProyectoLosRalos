namespace LosRalos.Application.Entities;

/// <summary>Catalogo que crece con el uso: el valor se crea la primera vez que alguien lo escribe.</summary>
public interface IEntidadCatalogo
{
    Guid Id { get; set; }
    string Nombre { get; set; }
    DateTime FechaCreacion { get; set; }
}
