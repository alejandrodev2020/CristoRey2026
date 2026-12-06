using MediatR;
using Service.Models.Configuration;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace Service.Query.ConfigurationQuery
{
    public class GetStatusWhatsAppQuery : IRequest<SendDataWhastAppModel>
    {
    }

    public class GetStatusWhatsAppQueryHandler : IRequestHandler<GetStatusWhatsAppQuery, SendDataWhastAppModel>
    {
        private readonly IHttpClientFactory _httpClientFactory;
        public GetStatusWhatsAppQueryHandler(IHttpClientFactory httpClientFactory) => _httpClientFactory = httpClientFactory;

        public Task<SendDataWhastAppModel> Handle(GetStatusWhatsAppQuery request, CancellationToken cancellationToken)
            => WhatsAppGateway.CallAsync(_httpClientFactory, HttpMethod.Get, "status", null, cancellationToken);
    }
}
