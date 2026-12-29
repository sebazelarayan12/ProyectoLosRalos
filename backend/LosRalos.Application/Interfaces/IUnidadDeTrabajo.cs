namespace LosRalos.Application.Interfaces;

public interface IUnidadDeTrabajo
{
    /// <summary>Ejecuta varias escrituras de repositorios como una sola: se confirman todas o ninguna.</summary>
    Task EnTransaccionAsync(Func<CancellationToken, Task> operacion, CancellationToken ct);
}
