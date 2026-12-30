using LosRalos.Application.Entities.Enums;

namespace LosRalos.Api.Authorization;

/// <summary>Roles habilitados por tipo de operacion, para usar en <c>[Authorize(Roles = ...)]</c>.</summary>
public static class Permisos
{
    /// <summary>Gestion de usuarios y auditoria.</summary>
    public const string Administracion = nameof(RolUsuario.Admin);

    /// <summary>Crear, editar y eliminar legajos y documentos, y los catalogos que usan esos formularios.</summary>
    public const string Escritura = $"{Administracion},{nameof(RolUsuario.Administrativo)}";

    /// <summary>Buscar profesionales y ver sus legajos y documentos.</summary>
    public const string Lectura = $"{Escritura},{nameof(RolUsuario.Visor)}";
}
