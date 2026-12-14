using Domain.Entities.PatientAggregate;
using MediatR;
using Service.Command.DoctorAggregate;

namespace Api.BackgroundServices
{
    /// <summary>
    /// Cada minuto avisa a los pacientes cuya cita aceptada empieza dentro de la próxima hora.
    /// Supone una sola instancia de la API en ejecución.
    /// </summary>
    public class AppointmentReminderWorker : BackgroundService
    {
        private static readonly TimeSpan Interval = TimeSpan.FromMinutes(1);
        private static readonly TimeSpan Anticipation = TimeSpan.FromHours(1);

        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<AppointmentReminderWorker> _logger;

        public AppointmentReminderWorker(IServiceScopeFactory scopeFactory, ILogger<AppointmentReminderWorker> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            using var timer = new PeriodicTimer(Interval);
            try
            {
                while (await timer.WaitForNextTickAsync(stoppingToken))
                    await SendDueAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                // La aplicación se está deteniendo.
            }
        }

        private async Task SendDueAsync(CancellationToken ct)
        {
            List<int> ids;
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var now = DateTime.UtcNow;
                ids = await scope.ServiceProvider.GetRequiredService<IPatientRepository>()
                    .GetPendingReminderIdsAsync(now, now.Add(Anticipation), ct);
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                _logger.LogError(ex, "No se pudieron buscar los recordatorios pendientes");
                return;
            }

            foreach (var id in ids)
            {
                try
                {
                    // Un ámbito por cita: el fallo de una no afecta a las demás.
                    using var scope = _scopeFactory.CreateScope();
                    await scope.ServiceProvider.GetRequiredService<IMediator>()
                        .Send(new SendDueAppointmentReminderCommand(id), ct);
                }
                catch (Exception ex) when (!ct.IsCancellationRequested)
                {
                    _logger.LogError(ex, "No se pudo enviar el recordatorio de la cita {Id}", id);
                }
            }
        }
    }
}
