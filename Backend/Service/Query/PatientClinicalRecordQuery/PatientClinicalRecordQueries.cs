using MediatR;
using Service.Common.ClinicalRecords;
using Service.Middleware;
using Service.Models.PatientClinicalRecord;

namespace Service.Query.PatientClinicalRecordQuery
{
    public class GetListPatientClinicalRecordQuery : IRequest<IReadOnlyList<PatientClinicalRecordModel>>
    {
        public int? PatientId { get; set; }
        public int Offset { get; set; }
        public int Limit { get; set; } = 50;
    }

    public class GetPatientClinicalRecordByIdQuery : IRequest<PatientClinicalRecordModel>
    {
        internal int Id { get; private set; }
        public void setId(int id) => Id = id;
    }

    public class GetListPatientClinicalRecordFileQuery : IRequest<IReadOnlyList<PatientClinicalRecordFileModel>>
    {
        internal int RecordId { get; private set; }
        public int? ClinicalHistoryId { get; set; }
        public int Offset { get; set; }
        public int Limit { get; set; } = 50;
        public void setId(int id) => RecordId = id;
    }

    public class DownloadPatientClinicalRecordFileQuery : IRequest<ClinicalRecordFileDownload>
    {
        internal int RecordId { get; private set; }
        internal int FileId { get; private set; }
        public void setId(int recordId, int fileId) { RecordId = recordId; FileId = fileId; }
    }

    public class PatientClinicalRecordQueryHandlers :
        IRequestHandler<GetListPatientClinicalRecordQuery, IReadOnlyList<PatientClinicalRecordModel>>,
        IRequestHandler<GetPatientClinicalRecordByIdQuery, PatientClinicalRecordModel>,
        IRequestHandler<GetListPatientClinicalRecordFileQuery, IReadOnlyList<PatientClinicalRecordFileModel>>,
        IRequestHandler<DownloadPatientClinicalRecordFileQuery, ClinicalRecordFileDownload>
    {
        private readonly IPatientClinicalRecordQueryRepository _query;
        private readonly IClinicalRecordDoctor _doctor;
        public PatientClinicalRecordQueryHandlers(IPatientClinicalRecordQueryRepository query, IClinicalRecordDoctor doctor)
        { _query = query; _doctor = doctor; }

        private static void ValidatePage(int offset, int limit)
        {
            if (offset < 0 || limit < 1 || limit > 100) throw new ArgumentException("Paginación inválida (Limit: 1–100).");
        }

        public Task<IReadOnlyList<PatientClinicalRecordModel>> Handle(GetListPatientClinicalRecordQuery request, CancellationToken ct)
        {
            var doctorId = _doctor.GetCurrent().DoctorId;
            ValidatePage(request.Offset, request.Limit);
            return _query.GetListAsync(doctorId, request.PatientId, request.Offset, request.Limit, ct);
        }

        public async Task<PatientClinicalRecordModel> Handle(GetPatientClinicalRecordByIdQuery request, CancellationToken ct) =>
            await _query.GetOwnedAsync(request.Id, _doctor.GetCurrent().DoctorId, ct)
            ?? throw new NotFoundException("Expediente no encontrado.");

        public async Task<IReadOnlyList<PatientClinicalRecordFileModel>> Handle(GetListPatientClinicalRecordFileQuery request, CancellationToken ct)
        {
            var doctorId = _doctor.GetCurrent().DoctorId;
            ValidatePage(request.Offset, request.Limit);
            _ = await _query.GetOwnedAsync(request.RecordId, doctorId, ct) ?? throw new NotFoundException("Expediente no encontrado.");
            return await _query.GetFilesAsync(request.RecordId, doctorId, request.ClinicalHistoryId, request.Offset, request.Limit, ct);
        }

        public async Task<ClinicalRecordFileDownload> Handle(DownloadPatientClinicalRecordFileQuery request, CancellationToken ct)
        {
            var file = await _query.GetFileOwnedAsync(request.RecordId, request.FileId, _doctor.GetCurrent().DoctorId, ct)
                ?? throw new NotFoundException("Archivo no encontrado.");
            if (file.Data == null && file.Url == null) throw new InvalidOperationException("El archivo no tiene contenido.");
            return file;
        }
    }
}
