using LosRalos.Application.Entities;
using LosRalos.Application.Entities.Enums;
using LosRalos.Application.Interfaces;

namespace LosRalos.Application.Common;

public static class AuditLogRepositoryExtensions
{
    /// <summary>Asienta una accion en la auditoria con fecha UTC. El detalle nunca debe llevar datos personales.</summary>
    public static Task RegistrarAsync(
        this IAuditLogRepository repo, AccionAudit accion, Guid? usuarioId, string? nombreUsuario, string? ip,
        Guid? profesionalId = null, string? detalle = null, CancellationToken ct = default)
        => repo.AddAsync(new AuditLog
        {
            Id = Guid.NewGuid(),
            UsuarioId = usuarioId,
            NombreUsuario = nombreUsuario,
            Accion = accion,
            ProfesionalId = profesionalId,
            DetalleExtra = detalle,
            Timestamp = DateTime.UtcNow,
            IpOrigen = ip
        }, ct);
}
