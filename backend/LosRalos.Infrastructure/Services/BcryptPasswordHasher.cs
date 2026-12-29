using LosRalos.Application.Interfaces;

namespace LosRalos.Infrastructure.Services;

public class BcryptPasswordHasher : IPasswordHasher
{
    private const int WorkFactor = 12;

    private readonly Lazy<string> _hashDeDescarte =
        new(() => BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString(), WorkFactor));

    public string Hash(string password) =>
        BCrypt.Net.BCrypt.HashPassword(password, WorkFactor);

    public bool Verify(string password, string hash) =>
        BCrypt.Net.BCrypt.Verify(password, hash);

    public bool VerifySinUsuario(string password)
    {
        Verify(password, _hashDeDescarte.Value);
        return false;
    }
}
