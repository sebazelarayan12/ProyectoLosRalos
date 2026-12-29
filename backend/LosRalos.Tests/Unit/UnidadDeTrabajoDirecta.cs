using LosRalos.Application.Interfaces;

namespace LosRalos.Tests.Unit;

/// <summary>Sin base de datos: ejecuta la operacion tal cual, para probar los services con repositorios mock.</summary>
internal sealed class UnidadDeTrabajoDirecta : IUnidadDeTrabajo
{
    public Task EnTransaccionAsync(Func<CancellationToken, Task> operacion, CancellationToken ct) => operacion(ct);
}
