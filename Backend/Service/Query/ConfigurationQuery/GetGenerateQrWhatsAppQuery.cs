using MediatR;
using Service.Models.Configuration;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace Service.Query.ConfigurationQuery
{
    public class GetGenerateQrWhatsAppQuery : IRequest<WhatsAppModel>
    {
    }

    public class GetGenerateQrWhatsAppQueryHandler : IRequestHandler<GetGenerateQrWhatsAppQuery, WhatsAppModel>
    {
        private readonly IHttpClientFactory _httpClientFactory;
        public GetGenerateQrWhatsAppQueryHandler(IHttpClientFactory httpClientFactory) => _httpClientFactory = httpClientFactory;

        public async Task<WhatsAppModel> Handle(GetGenerateQrWhatsAppQuery request, CancellationToken cancellationToken)
        {
            var result = await WhatsAppGateway.CallAsync(_httpClientFactory, HttpMethod.Get, "qr", null, cancellationToken);
            var message = result.Message;
            var ok = false;
            if (result.Status && !string.IsNullOrEmpty(result.Response))
            {
                // El servicio responde 202 (sin QR) cuando todavia inicializa o ya hay sesion activa.
                try
                {
                    using var doc = System.Text.Json.JsonDocument.Parse(result.Response);
                    var root = doc.RootElement;
                    var hasQr = root.TryGetProperty("response", out var qr) && qr.ValueKind == System.Text.Json.JsonValueKind.String && !string.IsNullOrEmpty(qr.GetString());
                    ok = hasQr;
                    if (!hasQr)
                        message = root.TryGetProperty("message", out var m) && m.ValueKind == System.Text.Json.JsonValueKind.String ? m.GetString() : "QR no disponible.";
                }
                catch (System.Text.Json.JsonException)
                {
                    message = "Respuesta invalida del servicio de WhatsApp.";
                }
            }
            return new WhatsAppModel
            {
                Success = ok,
                Image = ok ? result.Response : "",
                Message = ok ? "Generacion de Qr Exitosa!" : "Error al generar el Qr: " + message
            };
        }
    }
}
