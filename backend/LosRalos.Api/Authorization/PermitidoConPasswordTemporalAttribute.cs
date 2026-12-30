namespace LosRalos.Api.Authorization;

/// <summary>Endpoint que se puede usar aunque la persona todavia no haya elegido su propia password.</summary>
[AttributeUsage(AttributeTargets.Method)]
public sealed class PermitidoConPasswordTemporalAttribute : Attribute;
