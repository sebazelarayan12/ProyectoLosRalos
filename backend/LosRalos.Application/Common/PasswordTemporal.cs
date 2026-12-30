using System.Security.Cryptography;

namespace LosRalos.Application.Common;

/// <summary>Password al azar que el admin le pasa a la persona, que esta obligada a cambiarla al entrar.</summary>
public static class PasswordTemporal
{
    private const int Largo = 12;

    // Sin 0/O, 1/l/I: se dicta o se copia a mano.
    private const string Caracteres = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

    public static string Generar() => RandomNumberGenerator.GetString(Caracteres, Largo);
}
