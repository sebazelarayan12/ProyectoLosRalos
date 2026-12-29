using LosRalos.Application.Entities;
using LosRalos.Application.Entities.Enums;
using LosRalos.Application.Interfaces;
using LosRalos.Infrastructure.Persistence.Paginacion;
using Microsoft.EntityFrameworkCore;

namespace LosRalos.Infrastructure.Persistence.Repositories;

public class ProfesionalRepository(AppDbContext db) : IProfesionalRepository
{
    // Claves del cursor: (Apellido, FechaCreacion, Id) para orden por Apellido, o solo Dni (unico) para orden por Dni.
    // El largo del Dni (7 u 8 digitos) entra en la comparacion para que el orden sea numerico y no lexicografico.
    private record CursorData(string? Apellido, DateTime? FechaCreacion, Guid? Id, string? Dni);

    private static CursorData Claves(Profesional p, OrdenarPor ordenarPor)
        => ordenarPor is OrdenarPor.DniAsc or OrdenarPor.DniDesc
            ? new CursorData(null, null, null, p.Dni)
            : new CursorData(p.Apellido, p.FechaCreacion, p.Id, null);

    // Sin escapar, un "%" o "_" escrito por el usuario actuaria como comodin.
    private static string PatronContiene(string texto)
        => $"%{texto.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_")}%";

    public async Task<(List<Profesional> Items, string? NextCursor)> SearchAsync(
        string? busqueda, TipoLegajo? tipo, Guid? areaOperativaId, TipoEfector? tipoEfector,
        EstadoProfesionalFiltro? estado, OrdenarPor ordenarPor,
        string? cursor, int porPagina, CancellationToken ct)
    {
        IQueryable<Profesional> q = (estado ?? EstadoProfesionalFiltro.Activos) switch
        {
            EstadoProfesionalFiltro.Inactivos => db.Profesionales.Where(p => !p.Activo),
            EstadoProfesionalFiltro.Todos => db.Profesionales,
            _ => db.Profesionales.Where(p => p.Activo)
        };

        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            var patron = PatronContiene(busqueda);
            q = q.Where(p =>
                EF.Functions.ILike(p.Apellido, patron, "\\") ||
                (p.NroExpediente != null && EF.Functions.ILike(p.NroExpediente, patron, "\\")) ||
                EF.Functions.ILike(p.Dni, patron, "\\") ||
                (p.Cuil != null && EF.Functions.ILike(p.Cuil, patron, "\\")));
        }

        if (tipo.HasValue)
            q = q.Where(p => p.Tipo == tipo.Value);

        if (areaOperativaId.HasValue)
            q = q.Where(p => p.AreaOperativaId == areaOperativaId.Value);

        if (tipoEfector.HasValue)
            q = q.Where(p => p.TipoEfector == tipoEfector.Value);

        var cursorData = CursorCodec.Decodificar<CursorData>(cursor);

        if (ordenarPor is OrdenarPor.DniAsc or OrdenarPor.DniDesc)
        {
            if (cursorData?.Dni is { } cDni)
            {
                q = ordenarPor == OrdenarPor.DniAsc
                    ? q.Where(p => p.Dni.Length > cDni.Length || (p.Dni.Length == cDni.Length && string.Compare(p.Dni, cDni) > 0))
                    : q.Where(p => p.Dni.Length < cDni.Length || (p.Dni.Length == cDni.Length && string.Compare(p.Dni, cDni) < 0));
            }

            q = ordenarPor == OrdenarPor.DniAsc
                ? q.OrderBy(p => p.Dni.Length).ThenBy(p => p.Dni)
                : q.OrderByDescending(p => p.Dni.Length).ThenByDescending(p => p.Dni);
        }
        else
        {
            if (cursorData is { Apellido: { } ca, FechaCreacion: { } cf, Id: { } cid })
            {
                q = ordenarPor == OrdenarPor.ApellidoAsc
                    ? q.Where(p => string.Compare(p.Apellido, ca) > 0 || (p.Apellido == ca && (p.FechaCreacion > cf || (p.FechaCreacion == cf && p.Id.CompareTo(cid) > 0))))
                    : q.Where(p => string.Compare(p.Apellido, ca) < 0 || (p.Apellido == ca && (p.FechaCreacion > cf || (p.FechaCreacion == cf && p.Id.CompareTo(cid) > 0))));
            }

            q = ordenarPor == OrdenarPor.ApellidoAsc
                ? q.OrderBy(p => p.Apellido).ThenBy(p => p.FechaCreacion).ThenBy(p => p.Id)
                : q.OrderByDescending(p => p.Apellido).ThenBy(p => p.FechaCreacion).ThenBy(p => p.Id);
        }

        var items = await q
            .Include(p => p.Cargo)
            .Take(porPagina + 1)
            .AsNoTracking()
            .ToListAsync(ct)
            .ConfigureAwait(false);

        return CursorCodec.CortarPagina(items, porPagina, p => Claves(p, ordenarPor));
    }

    public async Task<Profesional?> GetByIdAsync(Guid id, CancellationToken ct)
        => await db.Profesionales
            // Identity resolution: dos documentos con el mismo TipoDocumento comparten instancia.
            .AsNoTrackingWithIdentityResolution()
            .Include(p => p.Cargo)
            .Include(p => p.AreaOperativa)
            .Include(p => p.Documentos.Where(d => d.EliminadoEn == null))
            .ThenInclude(d => d.TipoDocumento)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            .ConfigureAwait(false);

    public async Task<bool> ExistsDniAsync(string dni, Guid? excludeId, CancellationToken ct)
    {
        var q = db.Profesionales.Where(p => p.Dni == dni);
        if (excludeId.HasValue)
            q = q.Where(p => p.Id != excludeId.Value);
        return await q.AnyAsync(ct).ConfigureAwait(false);
    }

    public async Task<bool> ExistsCuilAsync(string? cuil, Guid? excludeId, CancellationToken ct)
    {
        var q = db.Profesionales.Where(p => p.Cuil == cuil);
        if (excludeId.HasValue)
            q = q.Where(p => p.Id != excludeId.Value);
        return await q.AnyAsync(ct).ConfigureAwait(false);
    }

    public async Task AddAsync(Profesional profesional, CancellationToken ct)
    {
        db.Profesionales.Add(profesional);
        await db.SaveChangesAsync(ct).ConfigureAwait(false);
    }

    public async Task UpdateAsync(Profesional profesional, CancellationToken ct)
    {
        // Solo la fila del profesional. Update() marcaria todo el grafo: reescribiria cada documento con los valores
        // leidos antes y podria restaurar uno eliminado mientras tanto.
        db.Entry(profesional).State = EntityState.Modified;
        await db.SaveChangesAsync(ct).ConfigureAwait(false);
    }

    public async Task DeleteAsync(Profesional profesional, CancellationToken ct)
    {
        // Los documentos eliminados conservan su fila (soft delete) y la FK es Restrict: se borran junto con el legajo.
        await db.Documentos
            .Where(d => d.ProfesionalId == profesional.Id && d.EliminadoEn != null)
            .ExecuteDeleteAsync(ct)
            .ConfigureAwait(false);

        db.Entry(profesional).State = EntityState.Deleted;
        await db.SaveChangesAsync(ct).ConfigureAwait(false);
    }
}
