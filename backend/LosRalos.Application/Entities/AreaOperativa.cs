namespace LosRalos.Application.Entities;

public class AreaOperativa : IEntidadCatalogo
{
    public Guid Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public DateTime FechaCreacion { get; set; }
}
