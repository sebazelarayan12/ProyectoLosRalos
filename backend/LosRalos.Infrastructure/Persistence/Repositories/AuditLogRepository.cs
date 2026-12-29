using LosRalos.Application.Entities;
using LosRalos.Application.Interfaces;
using LosRalos.Infrastructure.Persistence.Paginacion;
using Microsoft.EntityFrameworkCore;

namespace LosRalos.Infrastructure.Persistence.Repositories;

public class AuditLogRepository(AppDbContext db) : IAuditLogRepository
{
    public async Task AddAsync(AuditLog entry, CancellationToken ct = default)
    {
        db.AuditLogs.Add(entry);
        await db.SaveChangesAsync(ct).ConfigureAwait(false);
    }

    // Los filtros llegan como dias de calendario del hospital; Timestamp se guarda en UTC.
    private static readonly TimeZoneInfo ZonaHospital =
        TimeZoneInfo.FindSystemTimeZoneById("America/Argentina/Buenos_Aires");

    private record CursorData(DateTime Timestamp, Guid Id);

    private static DateTime InicioDelDiaUtc(DateTime dia)
        => TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(dia.Date, DateTimeKind.Unspecified), ZonaHospital);

    public async Task<(List<AuditLog> Items, string? NextCursor)> SearchAsync(
        Guid? usuarioId, Guid? profesionalId, DateTime? desde, DateTime? hasta,
        string? cursor, int porPagina, CancellationToken ct)
    {
        IQueryable<AuditLog> q = db.AuditLogs;

        if (usuarioId.HasValue)
            q = q.Where(a => a.UsuarioId == usuarioId.Value);

        if (profesionalId.HasValue)
            q = q.Where(a => a.ProfesionalId == profesionalId.Value);

        if (desde.HasValue)
        {
            var desdeUtc = InicioDelDiaUtc(desde.Value);
            q = q.Where(a => a.Timestamp >= desdeUtc);
        }

        if (hasta.HasValue)
        {
            // hasta llega como fecha sin hora (mismo formato que <input type="date">) — se
            // interpreta como el dia completo, no como medianoche exacta.
            var hastaUtcExclusivo = InicioDelDiaUtc(hasta.Value.AddDays(1));
            q = q.Where(a => a.Timestamp < hastaUtcExclusivo);
        }

        var cursorData = CursorCodec.Decodificar<CursorData>(cursor);
        if (cursorData is not null)
        {
            var (fecha, cid) = cursorData;
            q = q.Where(a => a.Timestamp < fecha || (a.Timestamp == fecha && a.Id.CompareTo(cid) > 0));
        }

        var items = await q
            .OrderByDescending(a => a.Timestamp)
            .ThenBy(a => a.Id)
            .Take(porPagina + 1)
            .AsNoTracking()
            .ToListAsync(ct)
            .ConfigureAwait(false);

        return CursorCodec.CortarPagina(items, porPagina, a => new CursorData(a.Timestamp, a.Id));
    }
}
