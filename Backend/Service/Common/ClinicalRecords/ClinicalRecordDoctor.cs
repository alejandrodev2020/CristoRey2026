using Microsoft.AspNetCore.Http;
using Service.Query.DoctorQuery;
using System.Security.Claims;

namespace Service.Common.ClinicalRecords
{
    public interface IClinicalRecordDoctor
    {
        (int DoctorId, int UserId) GetCurrent();
    }

    public sealed class ClinicalRecordForbiddenException : Exception
    {
        public ClinicalRecordForbiddenException() : base("Se requiere un doctor activo autenticado.") { }
    }

    public class ClinicalRecordDoctor : IClinicalRecordDoctor
    {
        private readonly IHttpContextAccessor _http;
        private readonly IDoctorQueryRepository _doctors;
        public ClinicalRecordDoctor(IHttpContextAccessor http, IDoctorQueryRepository doctors)
        { _http = http; _doctors = doctors; }

        public (int DoctorId, int UserId) GetCurrent()
        {
            var user = _http.HttpContext?.User;
            if (user?.Identity?.IsAuthenticated != true ||
                !int.TryParse(user.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var userId) || userId <= 0)
                throw new UnauthorizedAccessException("Usuario no autenticado.");
            var doctor = _doctors.GetDoctorByAuthUserId(userId);
            if (doctor == null || doctor.IsActive != true) throw new ClinicalRecordForbiddenException();
            return (doctor.Id, userId);
        }
    }
}
