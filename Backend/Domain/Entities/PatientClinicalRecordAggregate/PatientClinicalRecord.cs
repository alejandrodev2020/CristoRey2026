using Resources.Domain.Entities;
using System.ComponentModel.DataAnnotations.Schema;

namespace Domain.Entities.PatientClinicalRecordAggregate
{
    public class PatientClinicalRecord : BaseModel, IAggregateRoot
    {
        private PatientClinicalRecord() { }

        [Column("nPatientClinicalRecordId")]
        public override int Id { get; protected set; }
        [Column("nPatientId")]
        public int PatientId { get; private set; }
        [Column("nDoctorId")]
        public int DoctorId { get; private set; }

        public static PatientClinicalRecord CreateRecord(int patientId, int doctorId, int userId)
        {
            if (patientId <= 0 || doctorId <= 0) throw new ArgumentException("Paciente o doctor inválido.");
            return new PatientClinicalRecord
            {
                PatientId = patientId, DoctorId = doctorId, Status = true, UserCode = userId,
                Create = DateTime.UtcNow, Computed = DateTime.UtcNow
            };
        }
    }
}
