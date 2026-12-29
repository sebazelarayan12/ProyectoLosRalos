using LosRalos.Application.Entities;
using LosRalos.Application.Interfaces;

namespace LosRalos.Infrastructure.Persistence.Repositories;

public class CargoRepository(AppDbContext db) : CatalogoRepository<Cargo>(db), ICargoRepository;
