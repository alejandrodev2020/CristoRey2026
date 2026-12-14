using Domain.Entities.NotificationAggregate;
using Domain.Entities.PatientAggregate;
using Service.Models.Configuration;

namespace Service.Notifications
{
    /// <summary>
    /// Entrega un recordatorio de cita (bandeja, push y WhatsApp). Lo usan el botón del doctor y la tarea automática.
    /// </summary>
    public class AppointmentReminderSender
    {
        private readonly IPatientRepository _repository;
        private readonly INotificationRepository _notifications;
        private readonly FirebaseNotificationService _firebase;
        private readonly IHttpClientFactory _httpClientFactory;

        public AppointmentReminderSender(
            IPatientRepository repository,
            INotificationRepository notifications,
            FirebaseNotificationService firebase,
            IHttpClientFactory httpClientFactory)
        {
            _repository = repository;
            _notifications = notifications;
            _firebase = firebase;
            _httpClientFactory = httpClientFactory;
        }

        /// <summary>
        /// <paramref name="patient"/> debe venir de FindClinicalHistoryById. Guarda primero (bandeja y cambios
        /// pendientes de la cita) y después envía, para que un fallo de envío no provoque repetidos.
        /// </summary>
        public async Task SendAsync(Patient patient, ClinicalHistory history, int senderUserId, string message, CancellationToken ct)
        {
            const string title = "Recordatorio de cita";

            _notifications.Add(Notification.CreateNotification(
                targetUserId: patient.AuthUserId,
                senderUserId: senderUserId,
                title: title,
                message: message,
                type: "APPOINTMENT_REMINDER",
                actionUrl: history.Id.ToString()));
            await _repository.UnitOfWork.SaveEntitiesAsync(ct);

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

            await SendWhatsAppAsync(patient.Phone, message, history.Id, ct);
        }

        private async Task SendWhatsAppAsync(string? phone, string message, int historyId, CancellationToken ct)
        {
            var number = ToWhatsAppNumber(phone);
            if (number == null) return;

            try
            {
                var result = await WhatsAppGateway.CallAsync(_httpClientFactory, HttpMethod.Post, "send-data",
                    new { Number = number, Text = message }, ct);
                if (result.Status != true)
                    Console.WriteLine($"⚠️ Recordatorio de la cita {historyId} sin WhatsApp: {result.Message}");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"⚠️ Error enviando recordatorio por WhatsApp (cita {historyId}): {ex.Message}");
            }
        }

        /// <summary>Celular boliviano (8 dígitos, empieza en 6 o 7) con código de país; null si no lo es.</summary>
        public static string? ToWhatsAppNumber(string? phone)
        {
            var digits = new string((phone ?? "").Where(char.IsDigit).ToArray());
            if (digits.Length == 11 && digits.StartsWith("591")) digits = digits.Substring(3);
            return digits.Length == 8 && (digits[0] == '6' || digits[0] == '7') ? "591" + digits : null;
        }
    }
}
