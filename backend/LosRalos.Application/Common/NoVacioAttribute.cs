using System.ComponentModel.DataAnnotations;

namespace LosRalos.Application.Common;

/// <summary>
/// Para campos requeridos en un PATCH: ausente o null no modifica el campo, pero enviarlo en blanco es un error.
/// </summary>
[AttributeUsage(AttributeTargets.Property)]
public sealed class NoVacioAttribute() : ValidationAttribute("El campo {0} no puede quedar vacio.")
{
    public override bool IsValid(object? value) => value is not string texto || !string.IsNullOrWhiteSpace(texto);
}
