using MediatR;
using Service.Models.Configuration;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace Service.Command.ConfigurationAggregate
{
    public class SendDataWhtasAppCommand : IRequest<SendDataWhastAppModel>
    {
        public string Number { get; set; }
        public string Text { get; set; }
    }

    public class SendDataWhtasAppCommandHandler : IRequestHandler<SendDataWhtasAppCommand, SendDataWhastAppModel>
    {
        private readonly IHttpClientFactory _httpClientFactory;
        public SendDataWhtasAppCommandHandler(IHttpClientFactory httpClientFactory) => _httpClientFactory = httpClientFactory;

        public Task<SendDataWhastAppModel> Handle(SendDataWhtasAppCommand request, CancellationToken cancellationToken)
            => WhatsAppGateway.CallAsync(_httpClientFactory, HttpMethod.Post, "send-data", request, cancellationToken);
    }

    public class CloseSessionWhatsAppCommand : IRequest<SendDataWhastAppModel>
    {
    }

    public class CloseSessionWhatsAppCommandHandler : IRequestHandler<CloseSessionWhatsAppCommand, SendDataWhastAppModel>
    {
        private readonly IHttpClientFactory _httpClientFactory;
        public CloseSessionWhatsAppCommandHandler(IHttpClientFactory httpClientFactory) => _httpClientFactory = httpClientFactory;

        public Task<SendDataWhastAppModel> Handle(CloseSessionWhatsAppCommand request, CancellationToken cancellationToken)
            => WhatsAppGateway.CallAsync(_httpClientFactory, HttpMethod.Post, "logout", null, cancellationToken);
    }
}
