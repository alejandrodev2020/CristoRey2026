using MediatR;
using Service.Models.Notification;

namespace Service.Command.NotificationAggregate
{
    /// <summary>
    /// Envía una notificación desde la web. Audience: ALL | PATIENTS | DOCTORS | USERS (usa UserIds).
    /// </summary>
    public class SendNotificationCommand : IRequest<SendNotificationResultModel>
    {
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Audience { get; set; } = "ALL";
        public List<int>? UserIds { get; set; }
    }
}
