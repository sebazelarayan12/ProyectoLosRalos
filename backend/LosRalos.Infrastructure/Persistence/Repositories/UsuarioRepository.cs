using LosRalos.Application.Common;
using LosRalos.Application.Entities;
using LosRalos.Application.Entities.Enums;
using LosRalos.Application.Interfaces;
using LosRalos.Infrastructure.Persistence.Paginacion;
using Microsoft.EntityFrameworkCore;

namespace LosRalos.Infrastructure.Persistence.Repositories;

public class UsuarioRepository(AppDbContext db) : IUsuarioRepository
{
    private record CursorData(string Nombre, DateTime FechaCreacion, Guid Id);

    public Task<Usuario?> GetByEmailAsync(string email, CancellationToken ct = default)
    {
        var emailNormalizado = email.NormalizarEmail();
        return db.Usuarios
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email == emailNormalizado, ct);
    }

    public Task<Usuario?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Usuarios
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == id, ct);

    public Task<EstadoSesion?> GetEstadoSesionAsync(Guid id, CancellationToken ct = default)
        => db.Usuarios.Where(u => u.Id == id && u.Activo)
            .Select(u => new EstadoSesion(u.Rol, u.DebeCambiarPassword)).FirstOrDefaultAsync(ct);

    public async Task UpdateUltimoAccesoAsync(Guid id, DateTime timestamp, CancellationToken ct = default)
        => await db.Usuarios
            .Where(u => u.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.UltimoAcceso, timestamp), ct)
            .ConfigureAwait(false);

    public async Task<(List<Usuario> Items, string? NextCursor)> SearchAsync(
        string? cursor, int porPagina, CancellationToken ct)
    {
        IQueryable<Usuario> q = db.Usuarios;

        var cursorData = CursorCodec.Decodificar<CursorData>(cursor);
        if (cursorData is not null)
        {
            var cn = cursorData.Nombre;
            var cf = cursorData.FechaCreacion;
            var cid = cursorData.Id;
            q = q.Where(u =>
                string.Compare(u.Nombre, cn) > 0 ||
                (u.Nombre == cn && (u.FechaCreacion > cf || (u.FechaCreacion == cf && u.Id.CompareTo(cid) > 0))));
        }

        var items = await q
            .OrderBy(u => u.Nombre)
            .ThenBy(u => u.FechaCreacion)
            .ThenBy(u => u.Id)
            .Take(porPagina + 1)
            .AsNoTracking()
            .ToListAsync(ct)
            .ConfigureAwait(false);

        return CursorCodec.CortarPagina(items, porPagina, u => new CursorData(u.Nombre, u.FechaCreacion, u.Id));
    }

    public async Task<bool> ExistsEmailAsync(string email, Guid? excludeId, CancellationToken ct)
    {
        var emailNormalizado = email.NormalizarEmail();
        var q = db.Usuarios.Where(u => u.Email == emailNormalizado);
        if (excludeId.HasValue)
            q = q.Where(u => u.Id != excludeId.Value);
        return await q.AnyAsync(ct).ConfigureAwait(false);
    }

    public Task<int> CountActiveAdminsAsync(CancellationToken ct)
        => db.Usuarios.CountAsync(u => u.Rol == RolUsuario.Admin && u.Activo, ct);

    public async Task AddAsync(Usuario usuario, CancellationToken ct)
    {
        db.Usuarios.Add(usuario);
        await db.SaveChangesAsync(ct).ConfigureAwait(false);
    }

    public async Task UpdateAsync(Usuario usuario, CancellationToken ct)
    {
        db.Usuarios.Update(usuario);
        await db.SaveChangesAsync(ct).ConfigureAwait(false);
    }
}
