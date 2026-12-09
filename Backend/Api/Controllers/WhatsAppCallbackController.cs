using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System.Text.Json;

namespace Api.Controllers
{
    /// <summary>
    /// Recibe los eventos del microservicio de WhatsApp (NET_CALLBACK_URL) y los reenvía en
    /// tiempo real a la web por SignalR (/clienteHub, evento "WhatsAppEvent").
    /// Si existe la variable WHATSAPP_CALLBACK_KEY, el microservicio debe enviarla en el header X-Callback-Key.
    /// </summary>
    [ApiController]
    [AllowAnonymous]
    [Route("api/whatsapp/callback")]
    public class WhatsAppCallbackController : ControllerBase
    {
        private readonly IHubContext<ClienteHub> _hub;
        public WhatsAppCallbackController(IHubContext<ClienteHub> hub) => _hub = hub;

        [HttpPost("{eventName}")]
        public async Task<IActionResult> Receive(string eventName, [FromBody] JsonElement? body)
        {
            var key = Environment.GetEnvironmentVariable("WHATSAPP_CALLBACK_KEY");
            if (!string.IsNullOrWhiteSpace(key) && Request.Headers["X-Callback-Key"].ToString() != key)
                return Unauthorized();

            var evt = eventName.ToLowerInvariant();
            if (evt != "ready" && evt != "disconnected" && evt != "message" && evt != "qr")
                return NotFound();

            await _hub.Clients.All.SendAsync("WhatsAppEvent", new { type = evt, data = body });
            return Ok();
        }
    }
}
