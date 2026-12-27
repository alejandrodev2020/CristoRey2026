using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Service.Command.PatientClinicalRecordAggregate;
using Service.Common.ClinicalRecords;
using Service.Middleware;
using Service.Models.PatientClinicalRecord;
using Service.Query.PatientClinicalRecordQuery;
using System.ComponentModel.DataAnnotations;

namespace Api.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/doctor/clinical-records")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    [TypeFilter(typeof(ClinicalRecordExceptionFilter))]
    public class PatientClinicalRecordController : ControllerBase
    {
        private readonly IMediator _mediator;
        public PatientClinicalRecordController(IMediator mediator) => _mediator = mediator;

        /// <summary>Crea la carpeta del paciente para el doctor autenticado, o devuelve la existente.</summary>
        [HttpPost]
        public async Task<ActionResult<PatientClinicalRecordModel>> Create(CreatePatientClinicalRecordCommand command, CancellationToken ct)
            => Ok(await _mediator.Send(command, ct));

        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<PatientClinicalRecordModel>>> GetList([FromQuery] GetListPatientClinicalRecordQuery query, CancellationToken ct)
            => Ok(await _mediator.Send(query, ct));

        [HttpGet("{id:int}")]
        public async Task<ActionResult<PatientClinicalRecordModel>> GetById(int id, CancellationToken ct)
        {
            var query = new GetPatientClinicalRecordByIdQuery();
            query.setId(id);
            return Ok(await _mediator.Send(query, ct));
        }

        /// <summary>PDF con los datos del paciente y las atenciones, odontogramas, fotos y documentos del doctor autenticado.</summary>
        [HttpGet("patient/{patientId:int}/pdf")]
        public async Task<IActionResult> GetPdf(int patientId, CancellationToken ct)
        {
            var query = new GetPatientClinicalRecordPdfQuery();
            query.setPatientId(patientId);
            return File(await _mediator.Send(query, ct), "application/pdf", $"expediente-paciente-{patientId}.pdf");
        }

        [HttpGet("{id:int}/files")]
        public async Task<ActionResult<IReadOnlyList<PatientClinicalRecordFileModel>>> GetFiles(int id,
            [FromQuery] GetListPatientClinicalRecordFileQuery query, CancellationToken ct)
        {
            query.setId(id);
            return Ok(await _mediator.Send(query, ct));
        }

        /// <summary>Agrega un archivo; ClinicalHistoryId es opcional. Límite: 20 MiB por archivo.</summary>
        [HttpPost("{id:int}/files")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(21 * 1024 * 1024)]
        [RequestFormLimits(MultipartBodyLengthLimit = 21 * 1024 * 1024)]
        public async Task<ActionResult<PatientClinicalRecordFileModel>> Upload(int id,
            [FromForm] UploadClinicalRecordFileRequest request, CancellationToken ct)
        {
            if (request.File.Length <= 0 || request.File.Length > ClinicalRecordFileValidation.MaxFileSize)
                return BadRequest(new { message = "El archivo debe contener entre 1 byte y 20 MiB." });
            using var output = new MemoryStream();
            using var input = request.File.OpenReadStream();
            var buffer = new byte[81920];
            int read;
            while ((read = await input.ReadAsync(buffer, ct)) > 0)
            {
                if (output.Length + read > ClinicalRecordFileValidation.MaxFileSize)
                    return BadRequest(new { message = "El archivo supera los 20 MiB." });
                output.Write(buffer, 0, read);
            }
            var command = new UploadPatientClinicalRecordFileCommand
            {
                FileName = request.File.FileName, ContentType = request.File.ContentType,
                Data = output.ToArray(), ClinicalHistoryId = request.ClinicalHistoryId
            };
            command.setId(id);
            return Ok(await _mediator.Send(command, ct));
        }

        [HttpGet("{id:int}/files/{fileId:int}/download")]
        public async Task<IActionResult> Download(int id, int fileId, CancellationToken ct)
        {
            var query = new DownloadPatientClinicalRecordFileQuery();
            query.setId(id, fileId);
            var file = await _mediator.Send(query, ct);
            if (file.Url != null) return Redirect(file.Url);
            Response.Headers["X-Content-Type-Options"] = "nosniff";
            return File(file.Data!, file.ContentType, file.FileName);
        }

        [HttpDelete("{id:int}/files/{fileId:int}")]
        public async Task<IActionResult> DeleteFile(int id, int fileId, CancellationToken ct)
        {
            var command = new DeletePatientClinicalRecordFileCommand();
            command.setId(id, fileId);
            await _mediator.Send(command, ct);
            return NoContent();
        }
    }

    public class UploadClinicalRecordFileRequest
    {
        [Required]
        public IFormFile File { get; set; } = null!;
        public int? ClinicalHistoryId { get; set; }
    }

    // Scoped to this feature; existing endpoints retain their current error handling.
    public class ClinicalRecordExceptionFilter : IExceptionFilter
    {
        public void OnException(ExceptionContext context)
        {
            var status = context.Exception switch
            {
                NotFoundException => 404,
                ClinicalRecordForbiddenException => 403,
                UnauthorizedAccessException => 401,
                ArgumentException => 400,
                InvalidOperationException => 503,
                HttpRequestException => 502,
                _ => 0
            };
            if (status == 0) return;
            var message = status >= 500 ? "No se pudo completar la operación del expediente clínico." : context.Exception.Message;
            context.Result = new ObjectResult(new ProblemDetails { Status = status, Title = message }) { StatusCode = status };
            context.ExceptionHandled = true;
        }
    }
}
