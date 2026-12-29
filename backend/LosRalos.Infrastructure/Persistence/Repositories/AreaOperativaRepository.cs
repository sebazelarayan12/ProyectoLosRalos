using LosRalos.Application.Entities;
using LosRalos.Application.Interfaces;

namespace LosRalos.Infrastructure.Persistence.Repositories;

public class AreaOperativaRepository(AppDbContext db) : CatalogoRepository<AreaOperativa>(db), IAreaOperativaRepository;
