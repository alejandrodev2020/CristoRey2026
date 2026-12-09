using Domain.Entities.DoctorAggregate;
using MediatR;
using Microsoft.AspNetCore.Http;
using Service.Query.PatientQuery;
using System.Security.Claims;

namespace Service.Query.DoctorQuery
{
    public class MyDoctorProfileModel
    {
        public int Id { get; set; }
        public string FirstName { get; set; } = "";
        public string LastName { get; set; } = "";
        public string? Specialty { get; set; }
        /// <summary>1 libre, 2 ocupado, 3 no disponible.</summary>
        public int AvailabilityStatusId { get; set; }
    }

    /// <summary>Perfil del doctor autenticado.</summary>
    public class GetMyDoctorProfileQuery : IRequest<MyDoctorProfileModel> { }

    public class GetMyDoctorProfileQueryHandler : IRequestHandler<GetMyDoctorProfileQuery, MyDoctorProfileModel>
    {
        private readonly IPatientQueryRepository _query;
        private readonly IDoctorRepository _repository;
        private readonly IHttpContextAccessor _http;

        public GetMyDoctorProfileQueryHandler(IPatientQueryRepository query, IDoctorRepository repository, IHttpContextAccessor http)
        {
            _query = query;
            _repository = repository;
            _http = http;
        }

        public async Task<MyDoctorProfileModel> Handle(GetMyDoctorProfileQuery request, CancellationToken cancellationToken)
        {
            if (!int.TryParse(_http.HttpContext?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                throw new UnauthorizedAccessException("No se pudo identificar al usuario autenticado.");

            var doctor = _query.GetDoctorByAuthUserId(userId)
                ?? throw new InvalidOperationException("No existe un doctor asociado al usuario autenticado.");
            var entity = await _repository.FindByAuthUserIdAsync(userId);

            return new MyDoctorProfileModel
            {
                Id = doctor.Id,
                FirstName = doctor.FirstName,
                LastName = doctor.LastName,
                Specialty = doctor.Specialty,
                AvailabilityStatusId = entity?.AvailabilityStatusId ?? 1
            };
        }
    }
}
