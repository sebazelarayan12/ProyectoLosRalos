using System.ComponentModel.DataAnnotations;
using System.Runtime.CompilerServices;
using LosRalos.Application.Common;
using LosRalos.Application.Entities.Enums;

namespace LosRalos.Application.DTOs.Profesionales;

/// <summary>
/// Edicion parcial. Un campo ausente no se modifica; un opcional enviado en null se borra. System.Text.Json solo
/// invoca el setter de las propiedades presentes en el JSON, asi que los opcionales registran ahi que fueron enviados.
/// </summary>
public class PatchProfesionalRequest
{
    private readonly HashSet<string> _enviados = [];
    private string? _cuil;
    private EstadoCivil? _estadoCivil;
    private string? _domicilio;
    private string? _barrio;
    private string? _codigoPostal;
    private string? _telefono;
    private string? _email;
    private string? _matricula;
    private Nivel? _nivel;
    private Planta? _planta;
    private string? _nroExpediente;
    private TipoLegajo? _tipo;
    private DateOnly? _fechaIngreso;

    [NoVacio]
    [MaxLength(100)]
    public string? Apellido { get; set; }

    [NoVacio]
    [MaxLength(100)]
    public string? Nombre { get; set; }

    [NoVacio]
    [RegularExpression(@"^\d{1,2}\.\d{3}\.\d{3}$", ErrorMessage = "Formato de DNI invalido. Ejemplo: 12.345.678")]
    public string? Dni { get; set; }

    [RegularExpression(@"^\d{2}-\d{8}-\d{1}$", ErrorMessage = "Formato de CUIL invalido. Ejemplo: 20-12345678-0")]
    public string? Cuil { get => _cuil; set => _cuil = Registrar(value); }

    public DateOnly? FechaNacimiento { get; set; }
    public Sexo? Sexo { get; set; }
    public EstadoCivil? EstadoCivil { get => _estadoCivil; set => _estadoCivil = Registrar(value); }

    [MaxLength(200)]
    public string? Domicilio { get => _domicilio; set => _domicilio = Registrar(value); }

    [MaxLength(100)]
    public string? Barrio { get => _barrio; set => _barrio = Registrar(value); }

    [NoVacio]
    [MaxLength(100)]
    public string? Localidad { get; set; }

    [NoVacio]
    [MaxLength(100)]
    public string? Provincia { get; set; }

    [MaxLength(10)]
    public string? CodigoPostal { get => _codigoPostal; set => _codigoPostal = Registrar(value); }

    [MaxLength(20)]
    public string? Telefono { get => _telefono; set => _telefono = Registrar(value); }

    [MaxLength(150)]
    [EmailAddress]
    public string? Email { get => _email; set => _email = Registrar(value); }

    [MaxLength(50)]
    public string? Matricula { get => _matricula; set => _matricula = Registrar(value); }

    [NoVacio]
    [MaxLength(100)]
    public string? Cargo { get; set; }

    [NoVacio]
    [MaxLength(100)]
    public string? AreaOperativa { get; set; }

    public TipoEfector? TipoEfector { get; set; }

    public Nivel? Nivel { get => _nivel; set => _nivel = Registrar(value); }
    public Planta? Planta { get => _planta; set => _planta = Registrar(value); }

    [MaxLength(50)]
    public string? NroExpediente { get => _nroExpediente; set => _nroExpediente = Registrar(value); }

    public TipoLegajo? Tipo { get => _tipo; set => _tipo = Registrar(value); }

    public DateOnly? FechaIngreso { get => _fechaIngreso; set => _fechaIngreso = Registrar(value); }

    public bool FueEnviado(string campo) => _enviados.Contains(campo);

    private T Registrar<T>(T valor, [CallerMemberName] string campo = "")
    {
        _enviados.Add(campo);
        return valor;
    }
}
