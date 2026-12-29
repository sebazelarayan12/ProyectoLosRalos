namespace LosRalos.Application.Interfaces;

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string hash);

    /// <summary>Tarda lo mismo que <see cref="Verify"/> y siempre falla: para logins con un email que no existe.</summary>
    bool VerifySinUsuario(string password);
}
