using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Text.RegularExpressions;

namespace Service.Common.ClinicalRecords
{
    public class CloudinaryClinicalRecordImageService : IClinicalRecordImageService
    {
        private const string DEFAULT_ROOT_FOLDER = "CRISTOREY2026";

        private readonly Cloudinary? _cloudinary;
        private readonly string _rootFolder;
        private readonly ILogger<CloudinaryClinicalRecordImageService> _logger;

        public CloudinaryClinicalRecordImageService(IConfiguration configuration, ILogger<CloudinaryClinicalRecordImageService> logger)
        {
            _logger = logger;
            var cloudName = configuration["Cloudinary:CloudName"];
            var apiKey = configuration["Cloudinary:ApiKey"];
            var apiSecret = configuration["Cloudinary:ApiSecret"];
            _rootFolder = NormalizeFolder(configuration["Cloudinary:Folder"]) ?? DEFAULT_ROOT_FOLDER;

            if (string.IsNullOrWhiteSpace(cloudName) || string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(apiSecret))
            {
                _logger.LogWarning("Cloudinary no está configurado: las imágenes clínicas se guardarán en la base de datos.");
                return;
            }

            _cloudinary = new Cloudinary(new Account(cloudName, apiKey, apiSecret));
            _cloudinary.Api.Secure = !bool.TryParse(configuration["Cloudinary:Secure"], out var secure) || secure;
        }

        public bool IsConfigured => _cloudinary != null;

        public async Task<ClinicalRecordImage> UploadAsync(int doctorId, int patientId, byte[] data, CancellationToken ct)
        {
            var cloudinary = _cloudinary ?? throw new InvalidOperationException("Cloudinary no está configurado.");
            // The URL is readable by anyone who has it: use ids, never names, and an unguessable file name.
            var folder = $"{_rootFolder}/doctor-{doctorId}/paciente-{patientId}";
            var name = Guid.NewGuid().ToString("N");
            await using var stream = new MemoryStream(data, writable: false);
            var result = await cloudinary.UploadAsync(new ImageUploadParams
            {
                File = new FileDescription(name, stream), Folder = folder, PublicId = name,
                Overwrite = false, UniqueFilename = false, UseFilename = false
            }, ct);
            if (result.Error != null)
            {
                _logger.LogError("Cloudinary no pudo subir la imagen del paciente {PatientId}: {Error}", patientId, result.Error.Message);
                throw new InvalidOperationException("No se pudo subir la imagen. Inténtalo de nuevo.");
            }
            var url = result.SecureUrl?.AbsoluteUri;
            if (string.IsNullOrWhiteSpace(url))
                throw new InvalidOperationException("Cloudinary no devolvió la URL de la imagen.");
            return new ClinicalRecordImage(url, $"{folder}/{name}");
        }

        public async Task DeleteAsync(string publicId, CancellationToken ct)
        {
            var cloudinary = _cloudinary ?? throw new InvalidOperationException("Cloudinary no está configurado.");
            ct.ThrowIfCancellationRequested();
            var result = await cloudinary.DestroyAsync(new DeletionParams(publicId)
            { ResourceType = ResourceType.Image, Invalidate = true });
            if (result.Error != null || (result.Result != "ok" && result.Result != "not found"))
            {
                _logger.LogError("Cloudinary no pudo borrar {PublicId}: {Error}", publicId, result.Error?.Message ?? result.Result);
                throw new InvalidOperationException("No se pudo eliminar la imagen clínica.");
            }
        }

        private static string? NormalizeFolder(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            var normalized = Regex.Replace(value.Trim().ToUpperInvariant(), @"[^A-Z0-9_-]+", "-").Trim('-');
            return normalized.Length == 0 ? null : normalized;
        }
    }
}
