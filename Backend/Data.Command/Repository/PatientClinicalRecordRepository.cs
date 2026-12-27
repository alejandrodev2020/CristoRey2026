using Data.Command.Contexts;
using Domain.Entities.PatientClinicalRecordAggregate;
using Microsoft.EntityFrameworkCore;
using Resources.Domain.Entities.Repository;

namespace Data.Command.Repository
{
    public class PatientClinicalRecordRepository : BaseRepository<PatientClinicalRecord>, IPatientClinicalRecordRepository
    {
        public PatientClinicalRecordRepository(DbContexts context) : base(context) { }
        public IUnitOfWork UnitOfWork => _context;
        public PatientClinicalRecord Add(PatientClinicalRecord entity) => AddAux(entity);
        public PatientClinicalRecord Update(PatientClinicalRecord entity) => UpdateAux(entity);
        public void Delete(PatientClinicalRecord entity) => DeleteAux(entity);

        public Task<bool> PatientExistsAsync(int patientId, CancellationToken ct) =>
            _context.Patient.AnyAsync(p => p.Id == patientId && p.IsActive == true, ct);

        public async Task<PatientClinicalRecord> GetOrCreateAsync(int patientId, int doctorId, int userId, CancellationToken ct)
        {
            // Atomic and idempotent even when two requests create the same folder concurrently.
            var now = DateTime.UtcNow;
            await _context.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "PatientClinicalRecord" ("nPatientId", "nDoctorId", "nUsercode", "dCreate", "dCompDate", "bStatus")
                VALUES ({patientId}, {doctorId}, {userId}, {now}, {now}, TRUE)
                ON CONFLICT ("nPatientId", "nDoctorId") DO NOTHING
                """, ct);
            return await _context.PatientClinicalRecord.SingleAsync(r => r.PatientId == patientId && r.DoctorId == doctorId && r.Status, ct);
        }

        public Task<PatientClinicalRecord?> FindOwnedAsync(int recordId, int doctorId, CancellationToken ct) =>
            _context.PatientClinicalRecord.SingleOrDefaultAsync(r => r.Id == recordId && r.DoctorId == doctorId && r.Status, ct);

        public Task<bool> HistoryBelongsAsync(int historyId, int patientId, int doctorId, CancellationToken ct) =>
            _context.ClinicalHistory.AnyAsync(h => h.Id == historyId && h.PatientId == patientId && h.DoctorId == doctorId, ct);

        public Task<PatientClinicalRecordFile?> FindFileOwnedAsync(int recordId, int fileId, int doctorId, CancellationToken ct) =>
            _context.PatientClinicalRecordFile.SingleOrDefaultAsync(f => f.Id == fileId && f.PatientClinicalRecordId == recordId && f.Status &&
                _context.PatientClinicalRecord.Any(r => r.Id == f.PatientClinicalRecordId && r.DoctorId == doctorId && r.Status), ct);

        public void AddFile(PatientClinicalRecordFile file) => _context.PatientClinicalRecordFile.Add(file);
        public void DeleteFile(PatientClinicalRecordFile file) => _context.PatientClinicalRecordFile.Remove(file);
    }
}
