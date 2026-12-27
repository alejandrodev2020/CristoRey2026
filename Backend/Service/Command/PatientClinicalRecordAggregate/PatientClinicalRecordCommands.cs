using MediatR;
using Service.Models.PatientClinicalRecord;

namespace Service.Command.PatientClinicalRecordAggregate
{
    public class CreatePatientClinicalRecordCommand : IRequest<PatientClinicalRecordModel>
    {
        public int PatientId { get; set; }
    }

    public class UploadPatientClinicalRecordFileCommand : IRequest<PatientClinicalRecordFileModel>
    {
        internal int RecordId { get; private set; }
        public int? ClinicalHistoryId { get; set; }
        public string FileName { get; set; } = "";
        public string? ContentType { get; set; }
        public byte[] Data { get; set; } = Array.Empty<byte>();
        public void setId(int id) => RecordId = id;
    }

    public class DeletePatientClinicalRecordFileCommand : IRequest<Unit>
    {
        internal int RecordId { get; private set; }
        internal int FileId { get; private set; }
        public void setId(int recordId, int fileId) { RecordId = recordId; FileId = fileId; }
    }
}
