using MediatR;
using Service.Models.Notification;

namespace Service.Query.NotificationQuery
{
    public class GetNotificationUsersQuery : IRequest<IEnumerable<NotificationUserModel>>
    {
        public string? Audience { get; set; }
    }

    public class GetNotificationUsersQueryHandler : IRequestHandler<GetNotificationUsersQuery, IEnumerable<NotificationUserModel>>
    {
        private readonly INotificationQueryRepository _repository;
        public GetNotificationUsersQueryHandler(INotificationQueryRepository repository) => _repository = repository;

        public Task<IEnumerable<NotificationUserModel>> Handle(GetNotificationUsersQuery request, CancellationToken cancellationToken)
        {
            int[]? roles = (request.Audience ?? "").ToUpperInvariant() switch
            {
                "PATIENTS" => new[] { Domain.Entities.Classifiers.AuthRole.Values.PATIENT },
                "DOCTORS" => new[] { Domain.Entities.Classifiers.AuthRole.Values.DOCTOR },
                _ => null
            };

            var users = _repository.GetNotificationTargets(roles, null)
                .GroupBy(t => new { t.UserId, t.FullName, t.RoleId })
                .Select(g => new NotificationUserModel
                {
                    UserId = g.Key.UserId,
                    FullName = g.Key.FullName,
                    RoleId = g.Key.RoleId,
                    Devices = g.Count(x => !string.IsNullOrWhiteSpace(x.Token))
                });
            return Task.FromResult(users);
        }
    }
}
