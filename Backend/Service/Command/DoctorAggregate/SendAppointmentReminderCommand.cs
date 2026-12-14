using MediatR;

namespace Service.Command.DoctorAggregate
{
    /// <summary>
    /// El doctor autenticado envía un recordatorio (bandeja, push y WhatsApp) al paciente de una de sus citas.
    /// </summary>
    public class SendAppointmentReminderCommand : IRequest<Unit>
    {
        internal int ClinicalHistoryId { get; private set; }
        /// <summary>Mensaje opcional; si va vacío se arma uno con la fecha de la cita.</summary>
        public string? Message { get; set; }
        public void setId(int id) => ClinicalHistoryId = id;
    }
}
