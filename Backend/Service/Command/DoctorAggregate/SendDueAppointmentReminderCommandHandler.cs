using Domain.Entities.DoctorAggregate;
using Domain.Entities.PatientAggregate;
using MediatR;
using Service.Notifications;

namespace Service.Command.DoctorAggregate
{
    public class SendDueAppointmentReminderCommandHandler : IRequestHandler<SendDueAppointmentReminderCommand, bool>
    {
        private readonly IPatientRepository _repository;
        private readonly IDoctorRepository _doctors;
        private readonly AppointmentReminderSender _sender;

        public SendDueAppointmentReminderCommandHandler(
            IPatientRepository repository,
            IDoctorRepository doctors,
            AppointmentReminderSender sender)
        {
            _repository = repository;
            _doctors = doctors;
            _sender = sender;
        }

        public async Task<bool> Handle(SendDueAppointmentReminderCommand request, CancellationToken cancellationToken)
        {
            var patient = await _repository.FindClinicalHistoryById(request.ClinicalHistoryId);
            var history = patient?.ClinicalHistorys.SingleOrDefault(c => c.Id == request.ClinicalHistoryId);
            // La cita pudo cambiar entre la búsqueda y el envío.
            if (patient == null || history == null || history.StatusId != 2 || !history.AutoReminder ||
                history.ReminderSentAt != null || history.DoctorId == null)
                return false;

            var doctor = await _doctors.FindByIdAsync(history.DoctorId.Value);
            if (doctor == null) return false;

            var local = BoliviaTime.FromUtc(history.DateQuery);
            var message = $"Te recordamos tu cita de hoy a las {local:HH:mm} con el Dr. {doctor.FirstName} {doctor.LastName}.";
            // Cerca de medianoche "hoy" puede no ser cierto.
            if (local.Date != BoliviaTime.FromUtc(DateTime.UtcNow).Date)
                message = $"Te recordamos tu cita del {local:dd/MM/yyyy} a las {local:HH:mm} con el Dr. {doctor.FirstName} {doctor.LastName}.";

            history.MarkReminderSent(DateTime.UtcNow);
            _repository.Update(patient);
            await _sender.SendAsync(patient, history, doctor.AuthUserId, message, cancellationToken);
            return true;
        }
    }
}
