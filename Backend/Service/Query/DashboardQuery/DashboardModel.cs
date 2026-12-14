namespace Service.Query.DashboardQuery
{
    public record DashboardModel(
        string Period, DateTime From, DateTime To,
        DashboardMetric Appointments, DashboardMetric Patients, int FirstTimePatients,
        int DoctorsWithAppointments, int ActiveDoctors,
        int PendingRequests, int ExpiredRequests,
        DashboardMoney Collected,
        DashboardStatus Status,
        List<DashboardMonth> Trend,
        List<DashboardDoctorActivity> Doctors,
        DashboardAttention Attention);

    public record DashboardMetric(int Value, int Previous);
    public record DashboardMoney(decimal Value, decimal Previous);
    public record DashboardStatus(int Accepted, int Pending, int Cancelled);
    public record DashboardMonth(string Month, int Appointments, int FirstTimePatients, decimal Collected);
    public record DashboardDoctorActivity(int Id, string Name, string? Specialty, int AvailabilityStatusId,
                                          int Today, int Appointments, int Patients, int Pending, int Cancelled,
                                          DateTime? LastAppointment);
    public record DashboardAttention(int PendingSoon, int ExpiredRequests,
                                     List<string> DoctorsWithoutLocation, List<string> DoctorsWithoutSchedule,
                                     int PatientsWithoutPhone, int PatientsWithoutApp, int ActivePatients);
}
