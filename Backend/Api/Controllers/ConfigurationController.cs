using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service.Command.ConfigurationAggregate;
using Service.Models.Configuration;
using Service.Query.ConfigurationQuery;

namespace Api.Controllers
{
    [Produces("application/json")]
    [Route("api/configuration")]
    [ApiController]
    [Authorize]
    public class ConfigurationController : ControllerBase
    {
        private readonly IMediator _mediator;

        public ConfigurationController(IMediator mediator)
        {
            _mediator = mediator;
        }

        /// <summary>Genera el código QR para vincular WhatsApp.</summary>
        [HttpGet("whatsapp/generate-qr")]
        public async Task<ActionResult<WhatsAppModel>> GenerateQrWhatsApp()
        {
            return Ok(await _mediator.Send(new GetGenerateQrWhatsAppQuery()));
        }

        /// <summary>Estado de la sesión de WhatsApp.</summary>
        [HttpGet("whatsapp/status")]
        public async Task<ActionResult<SendDataWhastAppModel>> GetStatusSession()
        {
            return Ok(await _mediator.Send(new GetStatusWhatsAppQuery()));
        }

        /// <summary>Envía un mensaje de texto por WhatsApp.</summary>
        [HttpPost("whatsapp/send-data")]
        public async Task<ActionResult<SendDataWhastAppModel>> SendDataFromWhatsApp(SendDataWhtasAppCommand command)
        {
            return Ok(await _mediator.Send(command));
        }

        /// <summary>Envía una imagen (base64) con texto por WhatsApp.</summary>
        [HttpPost("whatsapp/send-image")]
        public async Task<ActionResult<SendDataWhastAppModel>> SendImageFromWhatsApp(SendImageWhatsAppCommand command)
        {
            return Ok(await _mediator.Send(command));
        }

        /// <summary>Cierra la sesión de WhatsApp.</summary>
        [HttpPost("whatsapp/close-session")]
        public async Task<ActionResult<SendDataWhastAppModel>> CloseSessionWhatsApp()
        {
            return Ok(await _mediator.Send(new CloseSessionWhatsAppCommand()));
        }
    }
}
