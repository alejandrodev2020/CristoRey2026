namespace Service.Models.PatientClinicalRecord
{
    public class PatientClinicalRecordModel
    {
        public int Id { get; set; }
        public int PatientId { get; set; }
        public int DoctorId { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class PatientClinicalRecordFileModel
    {
        public int Id { get; set; }
        public int PatientClinicalRecordId { get; set; }
        public int? ClinicalHistoryId { get; set; }
        public string FileName { get; set; } = null!;
        public string ContentType { get; set; } = null!;
        public long Size { get; set; }
        /// <summary>URL de la imagen en Cloudinary. Null si el archivo se obtiene con /download.</summary>
        public string? Url { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    // Internal download result. Never return bytes in metadata responses.
    public class ClinicalRecordFileDownload : PatientClinicalRecordFileModel
    {
        public byte[]? Data { get; set; }
    }
}
