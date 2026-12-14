using Domain.Dashboard;
using Service.Notifications;

namespace Service.Query.DashboardQuery
{
    /// <summary>
    /// Cálculos del panel del administrador. Los periodos son de calendario y en hora de Bolivia.
    /// No existe el estado "atendida": una cita cuenta mientras no esté cancelada.
    /// </summary>
    public static class DashboardCalculator
    {
        private const int Pending = 1, Accepted = 2, Cancelled = 3;

        public static DashboardModel Build(string? period, DateTime nowUtc,
                                           IReadOnlyCollection<DashboardAppointment> appointments,
                                           IReadOnlyCollection<DashboardDoctor> doctors,
                                           IReadOnlyCollection<DashboardPatient> patients)
        {
            var today = BoliviaTime.FromUtc(nowUtc).Date;
            var (name, from, to, previousFrom) = Range(period, today);

            var all = appointments.Select(a => (a, Day: BoliviaTime.FromUtc(a.DateQuery).Date)).ToList();
            var valid = all.Where(x => x.a.StatusId != Cancelled).ToList();
            var current = all.Where(x => x.Day >= from && x.Day < to).ToList();
            var currentValid = current.Where(x => x.a.StatusId != Cancelled).ToList();
            var previousValid = valid.Where(x => x.Day >= previousFrom && x.Day < from).ToList();

            // La fecha de alta del paciente se sobrescribe al editarlo: "primera vez" es su primera cita.
            var firstVisit = valid.GroupBy(x => x.a.PatientId).ToDictionary(g => g.Key, g => g.Min(x => x.Day));

            static decimal Paid(IEnumerable<(DashboardAppointment a, DateTime Day)> items) =>
                items.Where(x => x.a.WasPaid == true).Sum(x => x.a.TotalCost ?? 0);

            var pendingFuture = all.Where(x => x.a.StatusId == Pending && x.a.DateQuery > nowUtc).ToList();
            // Solo las vencidas recientes: las antiguas ya no requieren atención.
            var expired = all.Count(x => x.a.StatusId == Pending && x.a.DateQuery <= nowUtc && x.a.DateQuery > nowUtc.AddDays(-30));

            var trend = Enumerable.Range(0, 6)
                .Select(i => new DateTime(today.Year, today.Month, 1).AddMonths(i - 5))
                .Select(month =>
                {
                    var items = valid.Where(x => x.Day >= month && x.Day < month.AddMonths(1)).ToList();
                    return new DashboardMonth(month.ToString("yyyy-MM"), items.Count,
                        firstVisit.Values.Count(d => d >= month && d < month.AddMonths(1)), Paid(items));
                })
                .ToList();

            var activity = doctors.Select(d =>
                {
                    var mine = current.Where(x => x.a.DoctorId == d.Id).ToList();
                    var mineValid = mine.Where(x => x.a.StatusId != Cancelled).ToList();
                    var last = valid.Where(x => x.a.DoctorId == d.Id && x.a.StatusId == Accepted && x.a.DateQuery <= nowUtc)
                                    .Select(x => (DateTime?)x.a.DateQuery).Max();
                    return new DashboardDoctorActivity(d.Id, FullName(d), d.Specialty, d.AvailabilityStatusId,
                        valid.Count(x => x.a.DoctorId == d.Id && x.Day == today),
                        mineValid.Count,
                        mineValid.Select(x => x.a.PatientId).Distinct().Count(),
                        pendingFuture.Count(x => x.a.DoctorId == d.Id),
                        mine.Count(x => x.a.StatusId == Cancelled),
                        last.HasValue ? DateTime.SpecifyKind(last.Value, DateTimeKind.Utc) : null);
                })
                .OrderByDescending(d => d.Appointments).ThenBy(d => d.Name)
                .ToList();

            var attention = new DashboardAttention(
                pendingFuture.Count(x => x.a.DateQuery <= nowUtc.AddHours(48)),
                expired,
                doctors.Where(d => !(d.Latitude is not (null or 0) && d.Longitude is not (null or 0)) && string.IsNullOrWhiteSpace(d.Link))
                       .Select(FullName).ToList(),
                doctors.Where(d => string.IsNullOrWhiteSpace(d.ScheduleStart) || string.IsNullOrWhiteSpace(d.ScheduleEnd))
                       .Select(FullName).ToList(),
                patients.Count(p => AppointmentReminderSender.ToWhatsAppNumber(p.Phone) == null),
                patients.Count(p => !p.HasApp),
                patients.Count);

            return new DashboardModel(
                name, from, to.AddDays(-1),
                new DashboardMetric(currentValid.Count, previousValid.Count),
                new DashboardMetric(currentValid.Select(x => x.a.PatientId).Distinct().Count(),
                                    previousValid.Select(x => x.a.PatientId).Distinct().Count()),
                firstVisit.Values.Count(d => d >= from && d < to),
                activity.Count(d => d.Appointments > 0), doctors.Count,
                pendingFuture.Count, expired,
                new DashboardMoney(Paid(currentValid), Paid(previousValid)),
                new DashboardStatus(current.Count(x => x.a.StatusId == Accepted),
                                    current.Count(x => x.a.StatusId == Pending),
                                    current.Count(x => x.a.StatusId == Cancelled)),
                trend, activity, attention);
        }

        private static string FullName(DashboardDoctor d) => $"{d.FirstName} {d.LastName}".Trim();

        /// <summary>Intervalo [from, to) del periodo y comienzo del periodo anterior.</summary>
        private static (string Name, DateTime From, DateTime To, DateTime PreviousFrom) Range(string? period, DateTime today)
        {
            switch (period?.ToLowerInvariant())
            {
                case "day":
                    return ("day", today, today.AddDays(1), today.AddDays(-1));
                case "week":
                    var monday = today.AddDays(-(((int)today.DayOfWeek + 6) % 7));
                    return ("week", monday, monday.AddDays(7), monday.AddDays(-7));
                case "year":
                    var year = new DateTime(today.Year, 1, 1);
                    return ("year", year, year.AddYears(1), year.AddYears(-1));
                default:
                    var month = new DateTime(today.Year, today.Month, 1);
                    return ("month", month, month.AddMonths(1), month.AddMonths(-1));
            }
        }
    }
}
