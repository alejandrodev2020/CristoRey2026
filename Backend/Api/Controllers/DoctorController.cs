using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Service.Command.DoctorAggregate;
using Service.Command.PatientAggregate;
using Service.Models.Doctor;
using Service.Models.BaseModel;
using Service.Models.Patient;
using Service.Query.DoctorQuery;
using Service.Query.ToothQuery;
using Service.Command.UtilsAggregate;

namespace Api.Controllers
{
    [Produces("application/json")]
    [Route("api/doctor")]
    [ApiController]
    public class DoctorController : ControllerBase
    {
        private readonly IMediator _mediator;
        private readonly IHubContext<ClienteHub> _hubContext;  // Inyectamos el contexto de SignalR

        public DoctorController(IMediator mediator, IHubContext<ClienteHub> hubContext)
        {
            _mediator = mediator;
            _hubContext = hubContext;  // Inyectamos el contexto del Hub
        }

        /// <summary>
        /// Realiza un guardado de registro.
        /// </summary>
        /// <param name="command">modelo de datos a guardar</param>
        /// <returns></returns>
        [HttpPost]
        [Authorize]
        public async Task<ActionResult<DoctorModel>> CreateClient(CreateDoctorCommand command)
        {
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Registra un paciente asociado al doctor autenticado.
        /// </summary>
        /// <param name="command">Datos del paciente a registrar</param>
        /// <returns></returns>
        [HttpPost("patient")]
        [Authorize]
        public async Task<ActionResult<PatientModel>> CreatePatient(CreatePatientByDoctorCommand command)
        {
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Retorna ul listado de la entidad.
        /// </summary>
        /// <returns></returns>
        [HttpGet("list")]
        [Authorize]
        public async Task<ActionResult<GetListDoctorModel>> GetListProvider([FromQuery] GetListDoctorQuery model)
        {
            return Ok(await _mediator.Send(model));
        }



        /// <summary>
        /// Perfil del doctor autenticado (nombre, especialidad y disponibilidad).
        /// </summary>
        [HttpGet("me")]
        [Authorize]
        public async Task<ActionResult> GetMyProfile()
        {
            return Ok(await _mediator.Send(new GetMyDoctorProfileQuery()));
        }

        /// <summary>
        /// Realiza una busqueda dado el Identificador.
        /// </summary>
        /// <param name="id">parametro para realizar la busqueda</param>
        /// <returns></returns>
        [HttpGet("{id}")]
        [Authorize]
        public async Task<ActionResult<DoctorModel>> GetDoctorId(int id)
        {
            return await _mediator.Send(new GetDoctorByIdQuery { Id = id });
        }

        /// <summary>
        /// Realiza una actualizacion de un registro dado el Identificador.
        /// </summary>
        /// <param name="id">Parametro identificador de la entidad</param>
        /// <param name="command">Modelo de datoa a actualizar</param>
        /// <returns></returns>
        [HttpPut("{id}")]
        public async Task<ActionResult<Unit>> UpdateDoctor(int id, UpdateDoctorCommand command)
        {
            command.setId(id);
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Realiza una actualizacion de una baja.
        /// </summary>
        /// <param name="id">Parametro identificador de la entidad</param>
        /// <param name="command">Modelo de datoa a actualizar</param>
        /// <returns></returns>
        [HttpPut("{id}/low")]
        public async Task<ActionResult<Unit>> UpdateLowDoctor(int id, LowDoctorCommand command)
        {
            command.setId(id);
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Realiza una actualizacion de una baja.
        /// </summary>
        /// <param name="id">Parametro identificador de la entidad</param>
        /// <param name="command">Modelo de datoa a actualizar</param>
        /// <returns></returns>
        [HttpPut("{id}/up")]
        public async Task<ActionResult<Unit>> UpdateActiveDoctor(int id, ActivateDoctorCommand command)
        {
            command.setId(id);
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Actualiza el estado de disponibilidad del doctor autenticado.
        /// </summary>
        /// <param name="command">Estado de disponibilidad: 1 libre, 2 ocupado, 3 no disponible</param>
        /// <returns></returns>
        [HttpPut("availability")]
        [Authorize]
        public async Task<ActionResult<Unit>> UpdateAvailabilityStatus(UpdateDoctorAvailabilityStatusCommand command)
        {
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Realiza una busqueda dado el Identificador.
        /// </summary>
        /// <param name="id">parametro para realizar la busqueda</param>
        /// <returns></returns>
        [HttpGet("{id}/clinical-history")]
        public async Task<ActionResult<IEnumerable<ClinicalHistoryModel>>> GetClientById(int id, [FromQuery] GetListClinicalHistoryByDoctorIdQuery model)
        {
            model.setId(id);
            return Ok(await _mediator.Send(model));
        }

        /// <summary>
        /// Realiza una busqueda dado el Identificador.
        /// </summary>
        /// <param name="id">parametro para realizar la busqueda</param>
        /// <returns></returns>
        [HttpGet("clinical-history")]
        [Authorize]
        public async Task<ActionResult<ResponseGenericModel<GetListClinicalHistoryByPatientIdModel>>> GetListCLinical([FromQuery] GetListClinicalHistoryByDoctorLoggedQuery model)
        {
            return Ok(await _mediator.Send(model));
        }

        /// <summary>
        /// Crea una cita aceptada para el doctor autenticado y el paciente indicado.
        /// </summary>
        /// <param name="command">Modelo de datos de la cita a guardar</param>
        /// <returns></returns>
        [HttpPost("clinical-history")]
        [Authorize]
        public async Task<ActionResult<ResponseGenericCommand<Unit>>> CreateClinicalHistory(CreateClinicalHistoryByDoctorCommand command)
        {
            var response = await _mediator.Send(command);
            return StatusCode(int.TryParse(response.HttpCode, out var statusCode) ? statusCode : StatusCodes.Status500InternalServerError, response);
        }

        /// <summary>
        /// Realiza una actualizacion de un registro dado el Identificador.
        /// </summary>
        /// <param name="id">Parametro identificador de la entidad</param>
        /// <param name="command">Modelo de datoa a actualizar</param>
        /// <returns></returns>
        [HttpPut("clinical-history/{id}/acept")]
        public async Task<ActionResult<Unit>> AcpetClinicalHistory(int id, AceptClinicalHistoryCommand command)
        {
            command.setId(id);
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Realiza una actualizacion de un registro dado el Identificador.
        /// </summary>
        /// <param name="id">Parametro identificador de la entidad</param>
        /// <param name="command">Modelo de datoa a actualizar</param>
        /// <returns></returns>
        [HttpPut("clinical-history/{id}/reject")]
        public async Task<ActionResult<Unit>> RejectClinicalHistory(int id, RejectClinicalHistoryCommand command)
        {
            command.setId(id);
            return await _mediator.Send(command);
        }

        /// <summary>
        /// El doctor autenticado envía un recordatorio al paciente de una de sus citas.
        /// </summary>
        [HttpPost("clinical-history/{id}/reminder")]
        [Authorize]
        public async Task<ActionResult<Unit>> SendAppointmentReminder(int id, SendAppointmentReminderCommand command)
        {
            command.setId(id);
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Dientes registrados en una cita (opcional: puede venir vacío).
        /// </summary>
        [HttpGet("clinical-history/{id}/teeth")]
        [Authorize]
        public async Task<ActionResult<IEnumerable<ClinicalHistoryToothModel>>> GetClinicalHistoryTeeth(int id)
        {
            var query = new GetClinicalHistoryTeethQuery();
            query.setId(id);
            return Ok(await _mediator.Send(query));
        }

        /// <summary>
        /// El doctor autenticado documenta los dientes tratados en una de sus citas.
        /// </summary>
        [HttpPut("clinical-history/{id}/teeth")]
        [Authorize]
        public async Task<ActionResult<Unit>> SaveClinicalHistoryTeeth(int id, SaveClinicalHistoryTeethCommand command)
        {
            command.setId(id);
            return await _mediator.Send(command);
        }

        /// <summary>
        /// Historial dental del paciente: todas las piezas registradas en sus citas.
        /// </summary>
        [HttpGet("patient/{id}/teeth")]
        [Authorize]
        public async Task<ActionResult<IEnumerable<ClinicalHistoryToothModel>>> GetPatientTeeth(int id)
        {
            var query = new GetPatientTeethQuery();
            query.setId(id);
            return Ok(await _mediator.Send(query));
        }

        [HttpGet("{id}/appointments")]
        public async Task<ActionResult<IEnumerable<DoctorAppointmentHourModel>>> GetAppointmentsByDoctorId(int id, [FromQuery] GetAppointmentsByDoctorIdQuery query)
        {
            query.SetDoctorId(id);
            return Ok(await _mediator.Send(query));
        }
    }
}
