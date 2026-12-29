using LosRalos.Application.Interfaces;

namespace LosRalos.Infrastructure.Persistence;

public class UnidadDeTrabajo(AppDbContext db) : IUnidadDeTrabajo
{
    public async Task EnTransaccionAsync(Func<CancellationToken, Task> operacion, CancellationToken ct)
    {
        await using var transaccion = await db.Database.BeginTransactionAsync(ct).ConfigureAwait(false);
        await operacion(ct).ConfigureAwait(false);
        // Sin token: cancelar a mitad del commit dejaria sin saber si los cambios quedaron guardados.
        await transaccion.CommitAsync(CancellationToken.None).ConfigureAwait(false);
    }
}
