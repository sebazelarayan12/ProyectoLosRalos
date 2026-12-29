using Npgsql;
using Testcontainers.PostgreSql;

namespace LosRalos.Tests.Integration.Fixtures;

/// <summary>
/// Base de datos vacia y exclusiva de quien la crea, dentro de un unico contenedor compartido por toda la corrida.
/// Mantiene el aislamiento de un contenedor por test sin pagar su arranque. Testcontainers elimina el contenedor
/// al terminar el proceso.
/// </summary>
public sealed class BaseDeDatosDePrueba : IAsyncDisposable
{
    private static readonly Lazy<Task<PostgreSqlContainer>> Contenedor = new(async () =>
    {
        var contenedor = new PostgreSqlBuilder().WithImage("postgres:16").Build();
        await contenedor.StartAsync();
        return contenedor;
    });

    private readonly string _nombre = "test_" + Guid.NewGuid().ToString("N");
    private string? _connectionString;

    public async Task StartAsync()
    {
        await EjecutarAsync($"CREATE DATABASE {_nombre}");
        _connectionString = new NpgsqlConnectionStringBuilder((await Contenedor.Value).GetConnectionString())
        {
            Database = _nombre
        }.ConnectionString;
    }

    public string GetConnectionString()
        => _connectionString ?? throw new InvalidOperationException("Falta llamar a StartAsync.");

    public async ValueTask DisposeAsync()
    {
        if (_connectionString is null) return;

        await using (var conexion = new NpgsqlConnection(_connectionString))
            NpgsqlConnection.ClearPool(conexion);
        await EjecutarAsync($"DROP DATABASE IF EXISTS {_nombre} WITH (FORCE)");
    }

    private static async Task EjecutarAsync(string sql)
    {
        await using var conexion = new NpgsqlConnection((await Contenedor.Value).GetConnectionString());
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexion);
        await comando.ExecuteNonQueryAsync();
    }
}
