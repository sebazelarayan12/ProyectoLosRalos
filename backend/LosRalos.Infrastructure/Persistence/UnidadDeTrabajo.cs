using LosRalos.Application.Interfaces;

namespace LosRalos.Infrastructure.Persistence;

public class UnidadDeTrabajo(AppDbContext db) : IUnidadDeTrabajo
{
    public async Task EnTransaccionAsync(Func<CancellationToken, Task> operacion, CancellationToken ct)
    {
        await using var transaccion = await db.Database.BeginTransactionAsync(ct).ConfigureAwait(false);
        await operacion(ct).ConfigureAwait(false);
        await transaccion.CommitAsync(ct).ConfigureAwait(false);
    }
}
