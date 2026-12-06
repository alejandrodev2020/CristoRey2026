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
            var ok = result.Status && !string.IsNullOrEmpty(result.Response);
            return new WhatsAppModel
            {
                Success = ok,
                Image = ok ? result.Response : "",
                Message = ok ? "Generacion de Qr Exitosa!" : "Error al generar el Qr: " + result.Message
            };
        }
    }
}
