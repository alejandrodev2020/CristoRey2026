using MediatR;

namespace Service.Command.DoctorAggregate
{
    public class UpdateDoctorCommand : IRequest
    {
        public int Id { get; private set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public string? Phone { get; set; }
        public string? Ci { get; set; }
        public string? Nit { get; set; }
        public string? Photo { get; set; }
        public string? Ubication { get; set; }
        public int ZoneId { get; set; }
        public string? Latitude { get; set; }
        public string? Longitude { get; set; }
        public string? Specialty { get; set; }
        public bool? IsEmergency { get; set; }
        public string? ScheduleStart { get; set; }
        public string? ScheduleEnd { get; set; }
        public int? ReviewsCount { get; set; }
        public void setId(int id)
        {
            Id = id;
        }
    }
}
