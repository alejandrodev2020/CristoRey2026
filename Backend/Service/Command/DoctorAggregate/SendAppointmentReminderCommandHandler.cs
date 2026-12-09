using Domain.Entities.NotificationAggregate;
using Domain.Entities.PatientAggregate;
using MediatR;
using Microsoft.AspNetCore.Http;
using Service.Middleware;
using Service.Notifications;
using Service.Query.PatientQuery;
using System.Security.Claims;

namespace Service.Command.DoctorAggregate
{
    public class SendAppointmentReminderCommandHandler : IRequestHandler<SendAppointmentReminderCommand, Unit>
    {
        private readonly IPatientRepository _repository;
        private readonly IPatientQueryRepository _queryRepository;
        private readonly INotificationRepository _notifications;
        private readonly FirebaseNotificationService _firebase;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public SendAppointmentReminderCommandHandler(
            IPatientRepository repository,
            IPatientQueryRepository queryRepository,
            INotificationRepository notifications,
            FirebaseNotificationService firebase,
            IHttpContextAccessor httpContextAccessor)
        {
            _repository = repository;
            _queryRepository = queryRepository;
            _notifications = notifications;
            _firebase = firebase;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Unit> Handle(SendAppointmentReminderCommand request, CancellationToken cancellationToken)
        {
            var userIdClaim = _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdClaim, out int senderUserId))
                throw new ArgumentException("Usuario no válido.");

            var doctor = _queryRepository.GetDoctorByAuthUserId(senderUserId)
                ?? throw new NotFoundException("Doctor no encontrado para el usuario logueado.");

            var patient = await _repository.FindClinicalHistoryById(request.ClinicalHistoryId)
                ?? throw new NotFoundException("Cita no encontrada.");
            var history = patient.ClinicalHistorys.Single(c => c.Id == request.ClinicalHistoryId);

            // Un doctor solo puede recordarle a los pacientes de sus propias citas.
            if (history.DoctorId != doctor.Id)
                throw new ArgumentException("La cita no pertenece al doctor.");

            var title = "Recordatorio de cita";
            var message = string.IsNullOrWhiteSpace(request.Message)
                ? $"Te recordamos tu cita del {history.DateQuery:dd/MM/yyyy} a las {history.DateQuery:HH:mm} con el Dr. {doctor.FirstName} {doctor.LastName}."
                : request.Message.Trim();

            _notifications.Add(Notification.CreateNotification(
                targetUserId: patient.AuthUserId,
                senderUserId: senderUserId,
                title: title,
                message: message,
                type: "APPOINTMENT_REMINDER",
                actionUrl: history.Id.ToString()));
            await _repository.UnitOfWork.SaveEntitiesAsync(cancellationToken);

            var tokens = (patient.AuthUser?.Devices ?? Enumerable.Empty<dynamic>())
                .Select(d => (string?)d.DeviceToken)
                .Where(t => !string.IsNullOrWhiteSpace(t))
                .Distinct()
                .ToList();

            foreach (var token in tokens)
            {
                try
                {
                    await _firebase.SendAsync(token!, title, message, new Dictionary<string, string>
                    {
                        { "type", "APPOINTMENT_REMINDER" },
                        { "clinicalHistoryId", history.Id.ToString() }
                    });
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"❌ Error enviando recordatorio push: {ex.Message}");
                }
            }

            return Unit.Value;
        }
    }
}
