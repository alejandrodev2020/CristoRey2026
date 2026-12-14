namespace Domain.Dashboard
{
    /// <summary>Datos mínimos de una cita para calcular el panel. La fecha está en UTC.</summary>
    public record DashboardAppointment(int Id, int PatientId, int? DoctorId, int? StatusId, DateTime DateQuery, decimal? TotalCost, bool? WasPaid);

    public record DashboardDoctor(int Id, string FirstName, string? LastName, string? Specialty, int AvailabilityStatusId,
                                  double? Latitude, double? Longitude, string? Link, string? ScheduleStart, string? ScheduleEnd);

    public record DashboardPatient(int Id, string? Phone, bool HasApp);

    public interface IDashboardRepository
    {
        Task<List<DashboardAppointment>> GetAppointmentsAsync(CancellationToken ct);
        Task<List<DashboardDoctor>> GetActiveDoctorsAsync(CancellationToken ct);
        Task<List<DashboardPatient>> GetActivePatientsAsync(CancellationToken ct);
    }
}
