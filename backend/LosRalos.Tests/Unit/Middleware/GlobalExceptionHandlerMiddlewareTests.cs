using FluentAssertions;
using LosRalos.Api.Middleware;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using NSubstitute;

namespace LosRalos.Tests.Unit.Middleware;

public class GlobalExceptionHandlerMiddlewareTests
{
    [Theory]
    [InlineData(PostgresErrorCodes.UniqueViolation, 409)]
    [InlineData(PostgresErrorCodes.ForeignKeyViolation, 409)]
    [InlineData(PostgresErrorCodes.CheckViolation, 500)]
    public async Task ErrorDePostgres_SeTraduceAlStatusCorrecto(string sqlState, int esperado)
    {
        var excepcion = new DbUpdateException("x", new PostgresException("x", "ERROR", "ERROR", sqlState));
        var middleware = new GlobalExceptionHandlerMiddleware(
            _ => throw excepcion,
            NullLogger<GlobalExceptionHandlerMiddleware>.Instance,
            Substitute.For<IHostEnvironment>());
        var context = new DefaultHttpContext();

        await middleware.InvokeAsync(context);

        context.Response.StatusCode.Should().Be(esperado);
    }
}
