using Resources.Domain.Entities.Repository;

namespace Domain.Entities.PatientClinicalRecordAggregate
{
    public interface IPatientClinicalRecordRepository : IRepository<PatientClinicalRecord>
    {
        Task<bool> PatientExistsAsync(int patientId, CancellationToken cancellationToken);
        Task<PatientClinicalRecord> GetOrCreateAsync(int patientId, int doctorId, int userId, CancellationToken cancellationToken);
        Task<PatientClinicalRecord?> FindOwnedAsync(int recordId, int doctorId, CancellationToken cancellationToken);
        Task<bool> HistoryBelongsAsync(int historyId, int patientId, int doctorId, CancellationToken cancellationToken);
        Task<PatientClinicalRecordFile?> FindFileOwnedAsync(int recordId, int fileId, int doctorId, CancellationToken cancellationToken);
        void AddFile(PatientClinicalRecordFile file);
        void DeleteFile(PatientClinicalRecordFile file);
    }
}
