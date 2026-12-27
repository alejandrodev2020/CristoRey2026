using Resources.Domain.Entities;
using System.ComponentModel.DataAnnotations.Schema;

namespace Domain.Entities.PatientClinicalRecordAggregate
{
    public class PatientClinicalRecordFile : BaseModel, IAggregateChild<PatientClinicalRecord>
    {
        private PatientClinicalRecordFile() { }

        [Column("nPatientClinicalRecordFileId")]
        public override int Id { get; protected set; }
        [Column("nPatientClinicalRecordId")]
        public int PatientClinicalRecordId { get; private set; }
        [Column("nClinicalHistoryId")]
        public int? ClinicalHistoryId { get; private set; }
        [Column("sFileName")]
        public string FileName { get; private set; } = null!;
        [Column("sContentType")]
        public string ContentType { get; private set; } = null!;
        [Column("nSize")]
        public long Size { get; private set; }
        [Column("sData", TypeName = "bytea")]
        public byte[]? Data { get; private set; }
        [Column("sCloudinaryPublicId")]
        public string? CloudinaryPublicId { get; private set; }
        /// <summary>URL de la imagen en Cloudinary. Vacía si el archivo está en la base de datos.</summary>
        [Column("sUrl")]
        public string? Url { get; private set; }

        public static PatientClinicalRecordFile CreateFile(int recordId, int? historyId, string name,
            string contentType, long size, byte[]? data, string? url, string? publicId, int userId)
        {
            if (recordId <= 0 || size <= 0 || string.IsNullOrWhiteSpace(name) || name.Length > 255)
                throw new ArgumentException("Datos del archivo inválidos.");
            if (data != null ? publicId != null || url != null || data.LongLength != size
                             : string.IsNullOrWhiteSpace(publicId) || string.IsNullOrWhiteSpace(url))
                throw new ArgumentException("El archivo debe almacenarse en un solo proveedor.");
            return new PatientClinicalRecordFile
            {
                PatientClinicalRecordId = recordId, ClinicalHistoryId = historyId, FileName = name,
                ContentType = contentType, Size = size, Data = data, CloudinaryPublicId = publicId,
                Url = url, Status = true, UserCode = userId,
                Create = DateTime.UtcNow, Computed = DateTime.UtcNow
            };
        }
    }
}
