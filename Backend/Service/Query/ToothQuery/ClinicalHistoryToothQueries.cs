using MediatR;

namespace Service.Query.ToothQuery
{
    /// <summary>Pieza dental registrada en una cita.</summary>
    public class ClinicalHistoryToothModel
    {
        public int Id { get; set; }
        public int ClinicalHistoryId { get; set; }
        public int ToothCode { get; set; }
        public int ConditionId { get; set; }
        public string? Procedure { get; set; }
        public string? Surface { get; set; }
        public string? Notes { get; set; }
        /// <summary>Fecha de la cita (solo la consulta por paciente la llena).</summary>
        public DateTime? DateQuery { get; set; }
        public string? Motive { get; set; }
    }

    public interface IClinicalHistoryToothQueryRepository
    {
        IEnumerable<ClinicalHistoryToothModel> GetByClinicalHistoryId(int clinicalHistoryId);
        /// <summary>Todas las piezas registradas en las citas del paciente, de la más reciente a la más antigua.</summary>
        IEnumerable<ClinicalHistoryToothModel> GetByPatientId(int patientId);
    }

    public class GetClinicalHistoryTeethQuery : IRequest<IEnumerable<ClinicalHistoryToothModel>>
    {
        internal int ClinicalHistoryId { get; private set; }
        public void setId(int id) => ClinicalHistoryId = id;
    }

    public class GetClinicalHistoryTeethQueryHandler : IRequestHandler<GetClinicalHistoryTeethQuery, IEnumerable<ClinicalHistoryToothModel>>
    {
        private readonly IClinicalHistoryToothQueryRepository _query;
        public GetClinicalHistoryTeethQueryHandler(IClinicalHistoryToothQueryRepository query) => _query = query;

        public Task<IEnumerable<ClinicalHistoryToothModel>> Handle(GetClinicalHistoryTeethQuery request, CancellationToken cancellationToken)
            => Task.FromResult(_query.GetByClinicalHistoryId(request.ClinicalHistoryId));
    }

    public class GetPatientTeethQuery : IRequest<IEnumerable<ClinicalHistoryToothModel>>
    {
        internal int PatientId { get; private set; }
        public void setId(int id) => PatientId = id;
    }

    public class GetPatientTeethQueryHandler : IRequestHandler<GetPatientTeethQuery, IEnumerable<ClinicalHistoryToothModel>>
    {
        private readonly IClinicalHistoryToothQueryRepository _query;
        public GetPatientTeethQueryHandler(IClinicalHistoryToothQueryRepository query) => _query = query;

        public Task<IEnumerable<ClinicalHistoryToothModel>> Handle(GetPatientTeethQuery request, CancellationToken cancellationToken)
            => Task.FromResult(_query.GetByPatientId(request.PatientId));
    }
}
