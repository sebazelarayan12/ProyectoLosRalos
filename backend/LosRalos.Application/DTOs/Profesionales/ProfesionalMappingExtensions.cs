using LosRalos.Application.Common;
using LosRalos.Application.Entities;

namespace LosRalos.Application.DTOs.Profesionales;

public static class ProfesionalMappingExtensions
{
    private static int? CalcularAntiguedadAnios(DateOnly? fechaIngreso)
    {
        if (fechaIngreso is null) return null;
        var hoy = DateOnly.FromDateTime(DateTime.UtcNow);
        var anios = hoy.Year - fechaIngreso.Value.Year;
        if (fechaIngreso.Value > hoy.AddYears(-anios)) anios--;
        return anios;
    }

    public static ProfesionalDetalleResponse ToDetalleResponse(this Profesional p) => new()
    {
        Id = p.Id,
        Apellido = p.Apellido,
        Nombre = p.Nombre,
        Dni = p.Dni,
        Cuil = p.Cuil,
        FechaNacimiento = p.FechaNacimiento,
        Sexo = p.Sexo.ToString(),
        EstadoCivil = p.EstadoCivil?.ToString(),
        Domicilio = p.Domicilio,
        Barrio = p.Barrio,
        Localidad = p.Localidad,
        Provincia = p.Provincia,
        CodigoPostal = p.CodigoPostal,
        Telefono = p.Telefono,
        Email = p.Email,
        Matricula = p.Matricula,
        Cargo = p.Cargo?.Nombre ?? string.Empty,
        AreaOperativa = p.AreaOperativa?.Nombre ?? string.Empty,
        TipoEfector = p.TipoEfector.ToString(),
        Nivel = p.Nivel?.ToString(),
        Planta = p.Planta?.ToString(),
        NroExpediente = p.NroExpediente,
        Tipo = p.Tipo?.ToString(),
        FechaIngreso = p.FechaIngreso,
        AntiguedadAnios = CalcularAntiguedadAnios(p.FechaIngreso),
        Activo = p.Activo,
        FechaCreacion = p.FechaCreacion,
        FechaActualizacion = p.FechaActualizacion,
        Documentos = p.Documentos.Select(d => new DocumentoResumenResponse
        {
            Id = d.Id,
            TipoDocumento = d.TipoDocumento?.Nombre ?? string.Empty,
            NombreOriginal = d.NombreOriginal,
            ContentType = d.ContentType,
            TamanioBytes = d.TamanioBytes,
            FechaCarga = d.FechaCarga
        }).ToList()
    };

    public static ProfesionalResumenResponse ToResumenResponse(this Profesional p) => new()
    {
        Id = p.Id,
        Apellido = p.Apellido,
        Nombre = p.Nombre,
        Dni = p.Dni,
        Cuil = p.Cuil,
        Matricula = p.Matricula,
        Cargo = p.Cargo?.Nombre ?? string.Empty,
        NroExpediente = p.NroExpediente,
        Tipo = p.Tipo?.ToString()
    };

    public static Profesional ToEntity(this ProfesionalRequest req, Cargo cargo, AreaOperativa areaOperativa) => new()
    {
        Id = Guid.NewGuid(),
        Apellido = req.Apellido.Mayusculas(),
        Nombre = req.Nombre.Mayusculas(),
        Dni = req.Dni,
        Cuil = req.Cuil.NuloSiVacio(),
        FechaNacimiento = req.FechaNacimiento,
        Sexo = req.Sexo,
        EstadoCivil = req.EstadoCivil,
        Domicilio = req.Domicilio.NuloSiVacio()?.Mayusculas(),
        Barrio = req.Barrio.NuloSiVacio()?.Mayusculas(),
        Localidad = req.Localidad.Mayusculas(),
        Provincia = req.Provincia.Mayusculas(),
        CodigoPostal = req.CodigoPostal.NuloSiVacio(),
        Telefono = req.Telefono.NuloSiVacio(),
        Email = req.Email.NuloSiVacio(),
        Matricula = req.Matricula.NuloSiVacio()?.Mayusculas(),
        Cargo = cargo,
        CargoId = cargo.Id,
        AreaOperativa = areaOperativa,
        AreaOperativaId = areaOperativa.Id,
        TipoEfector = req.TipoEfector,
        Nivel = req.Nivel,
        Planta = req.Planta,
        NroExpediente = req.NroExpediente.NuloSiVacio()?.Mayusculas(),
        Tipo = req.Tipo,
        FechaIngreso = req.FechaIngreso,
        Activo = true,
        FechaCreacion = DateTime.UtcNow,
        FechaActualizacion = DateTime.UtcNow
    };

    /// <summary>
    /// Aplica solo los campos enviados y devuelve los nombres de los que cambiaron (nunca los valores).
    /// Un requerido en null se ignora; un opcional en null se borra.
    /// </summary>
    public static List<string> ApplyPatch(
        this Profesional p, PatchProfesionalRequest req, Cargo? cargo, AreaOperativa? areaOperativa)
    {
        var changed = new List<string>();

        void Requerido<T>(T? nuevo, T actual, Action<T> asignar, string campo)
        {
            if (nuevo is null || nuevo.Equals(actual)) return;
            asignar(nuevo);
            changed.Add(campo);
        }

        void Opcional<T>(T? nuevo, T? actual, Action<T?> asignar, string campo)
        {
            if (!req.FueEnviado(campo) || Equals(nuevo, actual)) return;
            asignar(nuevo);
            changed.Add(campo);
        }

        Requerido(req.Apellido?.Mayusculas(), p.Apellido, v => p.Apellido = v, nameof(p.Apellido));
        Requerido(req.Nombre?.Mayusculas(), p.Nombre, v => p.Nombre = v, nameof(p.Nombre));
        Requerido(req.Dni, p.Dni, v => p.Dni = v, nameof(p.Dni));
        Opcional(req.Cuil.NuloSiVacio(), p.Cuil, v => p.Cuil = v, nameof(p.Cuil));
        Requerido(req.FechaNacimiento, p.FechaNacimiento, v => p.FechaNacimiento = v!.Value, nameof(p.FechaNacimiento));
        Requerido(req.Sexo, p.Sexo, v => p.Sexo = v!.Value, nameof(p.Sexo));
        Opcional(req.EstadoCivil, p.EstadoCivil, v => p.EstadoCivil = v, nameof(p.EstadoCivil));
        Opcional(req.Domicilio.NuloSiVacio()?.Mayusculas(), p.Domicilio, v => p.Domicilio = v, nameof(p.Domicilio));
        Opcional(req.Barrio.NuloSiVacio()?.Mayusculas(), p.Barrio, v => p.Barrio = v, nameof(p.Barrio));
        Requerido(req.Localidad?.Mayusculas(), p.Localidad, v => p.Localidad = v, nameof(p.Localidad));
        Requerido(req.Provincia?.Mayusculas(), p.Provincia, v => p.Provincia = v, nameof(p.Provincia));
        Opcional(req.CodigoPostal.NuloSiVacio(), p.CodigoPostal, v => p.CodigoPostal = v, nameof(p.CodigoPostal));
        Opcional(req.Telefono.NuloSiVacio(), p.Telefono, v => p.Telefono = v, nameof(p.Telefono));
        Opcional(req.Email.NuloSiVacio(), p.Email, v => p.Email = v, nameof(p.Email));
        Opcional(req.Matricula.NuloSiVacio()?.Mayusculas(), p.Matricula, v => p.Matricula = v, nameof(p.Matricula));

        if (cargo is not null)
        {
            if (cargo.Id != p.CargoId) changed.Add(nameof(p.Cargo));
            p.Cargo = cargo;
            p.CargoId = cargo.Id;
        }

        if (areaOperativa is not null)
        {
            if (areaOperativa.Id != p.AreaOperativaId) changed.Add(nameof(p.AreaOperativa));
            p.AreaOperativa = areaOperativa;
            p.AreaOperativaId = areaOperativa.Id;
        }

        Requerido(req.TipoEfector, p.TipoEfector, v => p.TipoEfector = v!.Value, nameof(p.TipoEfector));
        Opcional(req.Nivel, p.Nivel, v => p.Nivel = v, nameof(p.Nivel));
        Opcional(req.Planta, p.Planta, v => p.Planta = v, nameof(p.Planta));
        Opcional(req.NroExpediente.NuloSiVacio()?.Mayusculas(), p.NroExpediente, v => p.NroExpediente = v, nameof(p.NroExpediente));
        Opcional(req.Tipo, p.Tipo, v => p.Tipo = v, nameof(p.Tipo));
        Opcional(req.FechaIngreso, p.FechaIngreso, v => p.FechaIngreso = v, nameof(p.FechaIngreso));

        return changed;
    }

    public static CargoResponse ToResponse(this Cargo c) => new()
    {
        Id = c.Id,
        Nombre = c.Nombre
    };

    public static AreaOperativaResponse ToResponse(this AreaOperativa a) => new()
    {
        Id = a.Id,
        Nombre = a.Nombre
    };
}
