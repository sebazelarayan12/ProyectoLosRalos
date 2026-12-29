using System.Text.Json;
using LosRalos.Application.Exceptions;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace LosRalos.Api.Middleware;

public class GlobalExceptionHandlerMiddleware(RequestDelegate next, ILogger<GlobalExceptionHandlerMiddleware> logger, IHostEnvironment env)
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // El cliente corto la conexion: no hay a quien responder ni es un error del servidor.
        }
        catch (Exception ex) when (!context.Response.HasStarted)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception ex)
    {
        context.Response.ContentType = "application/json";

        var (statusCode, type, message, errors) = ex switch
        {
            UnauthorizedException e => (401, "Unauthorized", e.Message, (Dictionary<string, string>?)null),
            ForbiddenException e => (403, "Forbidden", e.Message, null),
            NotFoundException e => (404, "NotFound", e.Message, null),
            ConflictException e => (409, "Conflict", e.Message, null),
            AppValidationException e => (400, "ValidationError", e.Message, e.Errors),
            // Red de seguridad para dos requests simultaneos: la validacion previa del service no los ve,
            // la restriccion de la base si.
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } } =>
                (409, "Conflict", "Ya existe un registro con esos datos.", null),
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation } } =>
                (409, "Conflict", "El registro esta en uso y no se puede modificar.", null),
            _ => (500, "InternalServerError", "Se produjo un error inesperado.", null)
        };

        if (statusCode == 500)
            logger.LogError(ex, "Error no manejado");

        context.Response.StatusCode = statusCode;

        object body = errors is not null
            ? new { type, message, errors }
            : new { type, message };

        if (statusCode == 500 && env.IsDevelopment())
        {
            body = new { type, message, detail = ex.ToString() };
        }

        await context.Response.WriteAsync(JsonSerializer.Serialize(body, JsonOptions));
    }
}
