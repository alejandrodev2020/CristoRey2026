using Domain.Entities.Classifiers;
using Domain.Entities.NotificationAggregate;
using MediatR;
using Microsoft.AspNetCore.Http;
using Service.Models.Notification;
using Service.Notifications;
using Service.Query.NotificationQuery;
using System.Security.Claims;

namespace Service.Command.NotificationAggregate
{
    public class SendNotificationCommandHandler : IRequestHandler<SendNotificationCommand, SendNotificationResultModel>
    {
        private readonly INotificationRepository _repository;
        private readonly INotificationQueryRepository _query;
        private readonly FirebaseNotificationService _firebase;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public SendNotificationCommandHandler(
            INotificationRepository repository,
            INotificationQueryRepository query,
            FirebaseNotificationService firebase,
            IHttpContextAccessor httpContextAccessor)
        {
            _repository = repository;
            _query = query;
            _firebase = firebase;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<SendNotificationResultModel> Handle(SendNotificationCommand request, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(request.Title)) throw new ArgumentException("El título es requerido");
            if (string.IsNullOrWhiteSpace(request.Message)) throw new ArgumentException("El mensaje es requerido");

            int[]? roleIds = null;
            int[]? userIds = null;
            switch ((request.Audience ?? "ALL").ToUpperInvariant())
            {
                case "PATIENTS": roleIds = new[] { AuthRole.Values.PATIENT }; break;
                case "DOCTORS": roleIds = new[] { AuthRole.Values.DOCTOR }; break;
                case "USERS":
                    userIds = request.UserIds?.Distinct().ToArray();
                    if (userIds == null || userIds.Length == 0)
                        throw new ArgumentException("Selecciona al menos un usuario");
                    break;
            }

            var targets = _query.GetNotificationTargets(roleIds, userIds).ToList();
            var result = new SendNotificationResultModel();

            int.TryParse(_httpContextAccessor.HttpContext?.User
                .FindFirst(ClaimTypes.NameIdentifier)?.Value, out int senderId);

            var users = targets.Select(t => t.UserId).Distinct().ToList();
            result.Users = users.Count;

            // Bandeja dentro de la app (una por usuario)
            foreach (var userId in users)
            {
                _repository.Add(Notification.CreateNotification(
                    userId, senderId, request.Title.Trim(), request.Message.Trim(), "ADMIN_MESSAGE", string.Empty));
            }
            if (users.Count > 0)
                await _repository.UnitOfWork.SaveEntitiesAsync(cancellationToken);

            // Push a cada dispositivo con token
            var tokens = targets.Where(t => !string.IsNullOrWhiteSpace(t.Token))
                                .Select(t => t.Token!).Distinct().ToList();
            result.Devices = tokens.Count;

            foreach (var token in tokens)
            {
                try
                {
                    await _firebase.SendAsync(token, request.Title.Trim(), request.Message.Trim(),
                        new Dictionary<string, string> { { "type", "ADMIN_MESSAGE" } });
                    result.Sent++;
                }
                catch (Exception ex)
                {
                    result.Failed++;
                    Console.WriteLine($"❌ Error enviando push: {ex.Message}");
                }
            }

            return result;
        }
    }
}
