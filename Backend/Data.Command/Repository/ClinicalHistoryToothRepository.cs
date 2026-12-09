using Data.Command.Contexts;
using Domain.Entities.PatientAggregate;
using Microsoft.EntityFrameworkCore;
using Resources.Domain.Entities.Repository;

namespace Data.Command.Repository
{
    public class ClinicalHistoryToothRepository : BaseRepository<ClinicalHistoryTooth>, IClinicalHistoryToothRepository
    {
        public ClinicalHistoryToothRepository(DbContexts context) : base(context)
        {
        }

        public IUnitOfWork UnitOfWork => _context;

        public ClinicalHistoryTooth Add(ClinicalHistoryTooth entity)
        {
            return AddAux(entity);
        }

        public void Delete(ClinicalHistoryTooth entity)
        {
            DeleteAux(entity);
        }

        public ClinicalHistoryTooth Update(ClinicalHistoryTooth entity)
        {
            return UpdateAux(entity);
        }

        public async Task<List<ClinicalHistoryTooth>> FindByClinicalHistoryIdAsync(int clinicalHistoryId)
        {
            return await _context.ClinicalHistoryTooth
                .Where(t => t.ClinicalHistoryId == clinicalHistoryId && t.Status)
                .ToListAsync();
        }
    }
}
