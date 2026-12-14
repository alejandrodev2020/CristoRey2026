using MediatR;

namespace Service.Command.DoctorAggregate
{
    /// <summary>Envía el recordatorio automático de una cita que está por empezar.</summary>
    public class SendDueAppointmentReminderCommand : IRequest<bool>
    {
        public int ClinicalHistoryId { get; }
        public SendDueAppointmentReminderCommand(int clinicalHistoryId) => ClinicalHistoryId = clinicalHistoryId;
    }
}
