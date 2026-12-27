using Domain.Entities.PatientClinicalRecordAggregate;
using MediatR;
using Microsoft.Extensions.Logging;
using Service.Common.ClinicalRecords;
using Service.Middleware;
using Service.Models.PatientClinicalRecord;

namespace Service.Command.PatientClinicalRecordAggregate
{
    public class PatientClinicalRecordCommandHandlers :
        IRequestHandler<CreatePatientClinicalRecordCommand, PatientClinicalRecordModel>,
        IRequestHandler<UploadPatientClinicalRecordFileCommand, PatientClinicalRecordFileModel>,
        IRequestHandler<DeletePatientClinicalRecordFileCommand, Unit>
    {
        private readonly IPatientClinicalRecordRepository _records;
        private readonly IClinicalRecordDoctor _doctor;
        private readonly IClinicalRecordImageService _images;
        private readonly ILogger<PatientClinicalRecordCommandHandlers> _logger;
        public PatientClinicalRecordCommandHandlers(IPatientClinicalRecordRepository records, IClinicalRecordDoctor doctor,
            IClinicalRecordImageService images, ILogger<PatientClinicalRecordCommandHandlers> logger)
        { _records = records; _doctor = doctor; _images = images; _logger = logger; }

        public async Task<PatientClinicalRecordModel> Handle(CreatePatientClinicalRecordCommand request, CancellationToken ct)
        {
            var doctor = _doctor.GetCurrent();
            if (!await _records.PatientExistsAsync(request.PatientId, ct)) throw new NotFoundException("Paciente no encontrado.");
            var record = await _records.GetOrCreateAsync(request.PatientId, doctor.DoctorId, doctor.UserId, ct);
            return new PatientClinicalRecordModel { Id = record.Id, PatientId = record.PatientId, DoctorId = record.DoctorId, CreatedAt = record.Create };
        }

        public async Task<PatientClinicalRecordFileModel> Handle(UploadPatientClinicalRecordFileCommand request, CancellationToken ct)
        {
            var doctor = _doctor.GetCurrent();
            var record = await _records.FindOwnedAsync(request.RecordId, doctor.DoctorId, ct)
                ?? throw new NotFoundException("Expediente no encontrado.");
            if (request.ClinicalHistoryId.HasValue &&
                !await _records.HistoryBelongsAsync(request.ClinicalHistoryId.Value, record.PatientId, doctor.DoctorId, ct))
                throw new NotFoundException("Historia clínica no encontrada en este expediente.");
            var validated = ClinicalRecordFileValidation.Validate(request.FileName, request.ContentType, request.Data);
            ClinicalRecordImage? image = null;
            // Without Cloudinary credentials the image is kept in the database, like any other document.
            if (validated.IsImage && _images.IsConfigured) image = await _images.UploadAsync(doctor.DoctorId, record.PatientId, request.Data, ct);
            try
            {
                var file = PatientClinicalRecordFile.CreateFile(record.Id, request.ClinicalHistoryId, validated.Name,
                    validated.ContentType, request.Data.LongLength, image == null ? request.Data : null,
                    image?.Url, image?.PublicId, doctor.UserId);
                _records.AddFile(file);
                await _records.UnitOfWork.SaveEntitiesAsync(ct);
                return new PatientClinicalRecordFileModel
                {
                    Id = file.Id, PatientClinicalRecordId = record.Id, ClinicalHistoryId = file.ClinicalHistoryId,
                    FileName = file.FileName, ContentType = file.ContentType, Size = file.Size, Url = file.Url, CreatedAt = file.Create
                };
            }
            catch
            {
                if (image != null)
                {
                    try { await _images.DeleteAsync(image.PublicId, CancellationToken.None); }
                    catch (Exception cleanupError)
                    { _logger.LogError(cleanupError, "No se pudo limpiar la imagen de una subida fallida al expediente {RecordId}.", record.Id); }
                }
                throw;
            }
        }

        public async Task<Unit> Handle(DeletePatientClinicalRecordFileCommand request, CancellationToken ct)
        {
            var file = await _records.FindFileOwnedAsync(request.RecordId, request.FileId, _doctor.GetCurrent().DoctorId, ct)
                ?? throw new NotFoundException("Archivo no encontrado.");
            // Retain the row on remote failure, allowing the doctor to retry deletion.
            if (file.CloudinaryPublicId != null) await _images.DeleteAsync(file.CloudinaryPublicId, ct);
            _records.DeleteFile(file);
            await _records.UnitOfWork.SaveEntitiesAsync(ct);
            return Unit.Value;
        }
    }
}
