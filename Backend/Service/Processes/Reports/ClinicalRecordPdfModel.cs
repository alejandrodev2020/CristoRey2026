using Service.Models.Doctor;
using Service.Models.Patient;
using Service.Models.PatientClinicalRecord;
using Service.Query.ToothQuery;

namespace Service.Processes.Reports
{
    public class ClinicalRecordPdfModel
    {
        public PatientModel Patient { get; init; } = null!;
        public DoctorModel Doctor { get; init; } = null!;
        /// <summary>Atenciones del doctor, de la más reciente a la más antigua.</summary>
        public IReadOnlyList<ClinicalHistoryModel> Histories { get; init; } = Array.Empty<ClinicalHistoryModel>();
        public ILookup<int, ClinicalHistoryToothModel> Teeth { get; init; } = Array.Empty<ClinicalHistoryToothModel>().ToLookup(t => t.ClinicalHistoryId);
        public IReadOnlyList<ClinicalRecordPdfPhoto> Photos { get; init; } = Array.Empty<ClinicalRecordPdfPhoto>();
        /// <summary>Fotos que no se incluyeron por superar el máximo.</summary>
        public int OmittedPhotos { get; init; }
        /// <summary>Archivos que no son imágenes: solo se listan.</summary>
        public IReadOnlyList<PatientClinicalRecordFileModel> Documents { get; init; } = Array.Empty<PatientClinicalRecordFileModel>();
        public DateTime PrintedAtUtc { get; init; }
    }

    /// <summary><c>Image</c> es null si la foto no se pudo leer.</summary>
    public record ClinicalRecordPdfPhoto(PatientClinicalRecordFileModel File, ReportImage? Image);

    public record ReportImage(byte[] Jpeg, int Width, int Height);
}
