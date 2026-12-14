using Domain.Dashboard;
using MediatR;

namespace Service.Query.DashboardQuery
{
    /// <summary>Resumen para el inicio del administrador.</summary>
    public class GetDashboardQuery : IRequest<DashboardModel>
    {
        /// <summary>day, week, month (por defecto) o year.</summary>
        public string? Period { get; set; }
    }

    public class GetDashboardQueryHandler : IRequestHandler<GetDashboardQuery, DashboardModel>
    {
        private readonly IDashboardRepository _repository;

        public GetDashboardQueryHandler(IDashboardRepository repository) => _repository = repository;

        public async Task<DashboardModel> Handle(GetDashboardQuery request, CancellationToken cancellationToken)
        {
            // Secuencial: las tres consultas comparten el mismo DbContext.
            var appointments = await _repository.GetAppointmentsAsync(cancellationToken);
            var doctors = await _repository.GetActiveDoctorsAsync(cancellationToken);
            var patients = await _repository.GetActivePatientsAsync(cancellationToken);

            return DashboardCalculator.Build(request.Period, DateTime.UtcNow, appointments, doctors, patients);
        }
    }
}
