using Data.Command.Contexts;
using Domain.Dashboard;
using Microsoft.EntityFrameworkCore;

namespace Data.Command.Repository
{
    public class DashboardRepository : IDashboardRepository
    {
        private readonly DbContexts _context;

        public DashboardRepository(DbContexts context) => _context = context;

        public Task<List<DashboardAppointment>> GetAppointmentsAsync(CancellationToken ct) =>
            _context.ClinicalHistory.AsNoTracking()
                .Where(c => c.IsActive != false)
                .Select(c => new DashboardAppointment(c.Id, c.PatientId, c.DoctorId, c.StatusId, c.DateQuery, c.TotalCost, c.WasPaid))
                .ToListAsync(ct);

        public Task<List<DashboardDoctor>> GetActiveDoctorsAsync(CancellationToken ct) =>
            _context.Doctor.AsNoTracking()
                .Where(d => d.IsActive == true)
                .Select(d => new DashboardDoctor(d.Id, d.FirstName, d.LastName, d.Specialty, d.AvailabilityStatusId,
                                                 d.Latitude, d.Longitude, d.Link, d.ScheduleStart, d.ScheduleEnd))
                .ToListAsync(ct);

        public Task<List<DashboardPatient>> GetActivePatientsAsync(CancellationToken ct) =>
            _context.Patient.AsNoTracking()
                .Where(p => p.IsActive == true)
                .Select(p => new DashboardPatient(p.Id, p.Phone,
                                                  p.AuthUser.Devices.Any(d => d.DeviceToken != null && d.DeviceToken != "")))
                .ToListAsync(ct);
    }
}
