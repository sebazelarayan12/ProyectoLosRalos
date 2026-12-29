using LosRalos.Application.Entities;
using LosRalos.Application.Interfaces;

namespace LosRalos.Infrastructure.Persistence.Repositories;

public class TipoDocumentoRepository(AppDbContext db) : CatalogoRepository<TipoDocumento>(db), ITipoDocumentoRepository;
