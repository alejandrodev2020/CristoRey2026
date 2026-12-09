using Domain.Entities.PatientAggregate;
using MediatR;
using Microsoft.AspNetCore.Http;
using Service.Middleware;
using Service.Query.PatientQuery;
using System.Security.Claims;

namespace Service.Command.DoctorAggregate
{
    public class ToothInput
    {
        /// <summary>Número FDI de la pieza (11-48 permanentes, 51-85 temporales).</summary>
        public int ToothCode { get; set; }
        /// <summary>1 sano, 2 caries, 3 tratado, 4 ausente/extraído.</summary>
        public int ConditionId { get; set; }
        public string? Procedure { get; set; }
        public string? Surface { get; set; }
        public string? Notes { get; set; }
    }

    /// <summary>
    /// Reemplaza los dientes registrados en una cita del doctor autenticado.
    /// Una lista vacía deja la cita sin dientes (es opcional).
    /// </summary>
    public class SaveClinicalHistoryTeethCommand : IRequest<Unit>
    {
        internal int ClinicalHistoryId { get; private set; }
        public List<ToothInput> Teeth { get; set; } = new();
        public void setId(int id) => ClinicalHistoryId = id;
    }

    public class SaveClinicalHistoryTeethCommandHandler : IRequestHandler<SaveClinicalHistoryTeethCommand, Unit>
    {
        private readonly IPatientRepository _patients;
        private readonly IPatientQueryRepository _patientsQuery;
        private readonly IClinicalHistoryToothRepository _teeth;
        private readonly IHttpContextAccessor _http;

        public SaveClinicalHistoryTeethCommandHandler(
            IPatientRepository patients,
            IPatientQueryRepository patientsQuery,
            IClinicalHistoryToothRepository teeth,
            IHttpContextAccessor http)
        {
            _patients = patients;
            _patientsQuery = patientsQuery;
            _teeth = teeth;
            _http = http;
        }

        public async Task<Unit> Handle(SaveClinicalHistoryTeethCommand request, CancellationToken cancellationToken)
        {
            if (!int.TryParse(_http.HttpContext?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                throw new ArgumentException("Usuario no válido.");

            var doctor = _patientsQuery.GetDoctorByAuthUserId(userId)
                ?? throw new NotFoundException("Doctor no encontrado para el usuario logueado.");

            var patient = await _patients.FindClinicalHistoryById(request.ClinicalHistoryId)
                ?? throw new NotFoundException("Cita no encontrada.");
            var history = patient.ClinicalHistorys.Single(c => c.Id == request.ClinicalHistoryId);

            // Un doctor solo documenta sus propias citas.
            if (history.DoctorId != doctor.Id)
                throw new ArgumentException("La cita no pertenece al doctor.");

            // Una sola fila por pieza: si llegan repetidas, gana la última.
            var incoming = (request.Teeth ?? new List<ToothInput>())
                .GroupBy(t => t.ToothCode)
                .Select(g => g.Last())
                .ToList();

            var existing = await _teeth.FindByClinicalHistoryIdAsync(request.ClinicalHistoryId);

            foreach (var row in existing.Where(e => incoming.All(i => i.ToothCode != e.ToothCode)))
                _teeth.Delete(row);

            foreach (var item in incoming)
            {
                var row = existing.FirstOrDefault(e => e.ToothCode == item.ToothCode);
                if (row == null)
                    _teeth.Add(ClinicalHistoryTooth.Create(request.ClinicalHistoryId, item.ToothCode,
                        item.ConditionId, item.Procedure, item.Surface, item.Notes));
                else
                {
                    row.Update(item.ToothCode, item.ConditionId, item.Procedure, item.Surface, item.Notes);
                    _teeth.Update(row);
                }
            }

            await _teeth.UnitOfWork.SaveEntitiesAsync(cancellationToken);
            return Unit.Value;
        }
    }
}
