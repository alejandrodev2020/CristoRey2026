namespace Service.Common.ClinicalRecords
{
    public record ClinicalRecordImage(string Url, string PublicId);

    public interface IClinicalRecordImageService
    {
        /// <summary>Falso si faltan las credenciales: la imagen se guarda en la base de datos.</summary>
        bool IsConfigured { get; }

        /// <summary>Sube la imagen en {Carpeta}/doctor-{id}/paciente-{id} y devuelve su URL y su identificador.</summary>
        Task<ClinicalRecordImage> UploadAsync(int doctorId, int patientId, byte[] data, CancellationToken ct);

        /// <summary>Borra la imagen por su identificador de Cloudinary.</summary>
        Task DeleteAsync(string publicId, CancellationToken ct);
    }
}
