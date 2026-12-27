using Service.Models.PatientClinicalRecord;

namespace Service.Query.PatientClinicalRecordQuery
{
    public interface IPatientClinicalRecordQueryRepository
    {
        Task<IReadOnlyList<PatientClinicalRecordModel>> GetListAsync(int doctorId, int? patientId, int offset, int limit, CancellationToken ct);
        Task<PatientClinicalRecordModel?> GetOwnedAsync(int recordId, int doctorId, CancellationToken ct);
        Task<IReadOnlyList<PatientClinicalRecordFileModel>> GetFilesAsync(int recordId, int doctorId, int? clinicalHistoryId, int offset, int limit, CancellationToken ct);
        Task<ClinicalRecordFileDownload?> GetFileOwnedAsync(int recordId, int fileId, int doctorId, CancellationToken ct);
    }
}
