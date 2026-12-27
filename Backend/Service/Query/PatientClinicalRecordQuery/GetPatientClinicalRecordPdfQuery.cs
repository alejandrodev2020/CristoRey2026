using MediatR;
using Service.Common.ClinicalRecords;
using Service.Middleware;
using Service.Models.PatientClinicalRecord;
using Service.Processes.Reports;
using Service.Query.DoctorQuery;
using Service.Query.PatientQuery;
using Service.Query.ToothQuery;

namespace Service.Query.PatientClinicalRecordQuery
{
    public class GetPatientClinicalRecordPdfQuery : IRequest<byte[]>
    {
        internal int PatientId { get; private set; }
        public void setPatientId(int patientId) => PatientId = patientId;
    }

    public class GetPatientClinicalRecordPdfQueryHandler : IRequestHandler<GetPatientClinicalRecordPdfQuery, byte[]>
    {
        private const int MaxPhotos = 100;

        private readonly IClinicalRecordDoctor _doctor;
        private readonly IDoctorQueryRepository _doctors;
        private readonly IPatientQueryRepository _patients;
        private readonly IClinicalHistoryToothQueryRepository _teeth;
        private readonly IPatientClinicalRecordQueryRepository _records;
        private readonly IClinicalRecordPhotoLoader _photos;
        private readonly ClinicalRecordPdfRenderer _renderer;

        public GetPatientClinicalRecordPdfQueryHandler(IClinicalRecordDoctor doctor, IDoctorQueryRepository doctors, IPatientQueryRepository patients,
            IClinicalHistoryToothQueryRepository teeth, IPatientClinicalRecordQueryRepository records, IClinicalRecordPhotoLoader photos, ClinicalRecordPdfRenderer renderer)
        { _doctor = doctor; _doctors = doctors; _patients = patients; _teeth = teeth; _records = records; _photos = photos; _renderer = renderer; }

        public async Task<byte[]> Handle(GetPatientClinicalRecordPdfQuery request, CancellationToken ct)
        {
            var (doctorId, userId) = _doctor.GetCurrent();
            var histories = _patients.GetListClinicalHistoryByPatientId(request.PatientId, doctorId, int.MaxValue, 0)
                .ClinicalHistorys.Where(h => h != null).OrderByDescending(h => h!.DateQuery).Select(h => h!).ToList();
            var record = (await _records.GetListAsync(doctorId, request.PatientId, 0, 1, ct)).FirstOrDefault();
            // Sin atenciones ni expediente propio, el paciente no es de este doctor.
            if (histories.Count == 0 && record == null) throw new NotFoundException("Expediente no encontrado.");

            var patient = _patients.GetPatientById(request.PatientId) ?? histories.FirstOrDefault()?.Patient
                ?? throw new NotFoundException("Paciente no encontrado.");
            var files = record == null
                ? Array.Empty<PatientClinicalRecordFileModel>()
                : await _records.GetFilesAsync(record.Id, doctorId, null, 0, int.MaxValue, ct);
            var images = files.Where(f => f.ContentType.StartsWith("image/", StringComparison.Ordinal)).ToList();

            return _renderer.Render(new ClinicalRecordPdfModel
            {
                Patient = patient,
                Doctor = _doctors.GetDoctorByAuthUserId(userId),
                Histories = histories,
                Teeth = _teeth.GetByPatientId(request.PatientId).ToLookup(t => t.ClinicalHistoryId),
                Photos = await _photos.LoadAsync(images.Take(MaxPhotos).ToList(), doctorId, ct),
                OmittedPhotos = Math.Max(0, images.Count - MaxPhotos),
                Documents = files.Except(images).ToList(),
                PrintedAtUtc = DateTime.UtcNow
            });
        }
    }
}
