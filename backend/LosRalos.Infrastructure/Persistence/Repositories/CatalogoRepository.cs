using LosRalos.Application.Common;
using LosRalos.Application.Entities;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace LosRalos.Infrastructure.Persistence.Repositories;

/// <summary>Get-or-create sobre un catalogo con indice unico en <c>lower("Nombre")</c>.</summary>
public abstract class CatalogoRepository<T>(AppDbContext db) where T : class, IEntidadCatalogo, new()
{
    public async Task<T> GetOrCreateAsync(string nombre, CancellationToken ct)
    {
        var nombreNormalizado = nombre.Mayusculas();

        var existente = await BuscarAsync(nombreNormalizado, ct).ConfigureAwait(false);
        if (existente is not null)
            return existente;

        var nuevo = new T
        {
            Id = Guid.NewGuid(),
            Nombre = nombreNormalizado,
            FechaCreacion = DateTime.UtcNow
        };

        db.Set<T>().Add(nuevo);
        try
        {
            await db.SaveChangesAsync(ct).ConfigureAwait(false);
            return nuevo;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Otro request creo el mismo nombre entre la busqueda y el insert: se usa el que quedo guardado.
            db.Entry(nuevo).State = EntityState.Detached;
            return await BuscarAsync(nombreNormalizado, ct).ConfigureAwait(false) ?? throw new InvalidOperationException(
                "El catalogo informo un nombre duplicado que no se encontro al releer.", ex);
        }
    }

    public Task<List<T>> ListAllAsync(CancellationToken ct)
        => db.Set<T>().AsNoTracking().OrderBy(x => x.Nombre).ToListAsync(ct);

    private Task<T?> BuscarAsync(string nombreNormalizado, CancellationToken ct)
        => db.Set<T>().FirstOrDefaultAsync(x => x.Nombre.ToLower() == nombreNormalizado.ToLower(), ct);
}
