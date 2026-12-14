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
        private readonly AppointmentReminderSender _sender;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public SendAppointmentReminderCommandHandler(
            IPatientRepository repository,
            IPatientQueryRepository queryRepository,
            AppointmentReminderSender sender,
            IHttpContextAccessor httpContextAccessor)
        {
            _repository = repository;
            _queryRepository = queryRepository;
            _sender = sender;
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

            var local = BoliviaTime.FromUtc(history.DateQuery);
            var message = string.IsNullOrWhiteSpace(request.Message)
                ? $"Te recordamos tu cita del {local:dd/MM/yyyy} a las {local:HH:mm} con el Dr. {doctor.FirstName} {doctor.LastName}."
                : request.Message.Trim();

            await _sender.SendAsync(patient, history, senderUserId, message, cancellationToken);

            return Unit.Value;
        }
    }
}
