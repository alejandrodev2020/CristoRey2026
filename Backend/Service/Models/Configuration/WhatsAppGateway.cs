using System;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading;
using System.Threading.Tasks;

namespace Service.Models.Configuration
{
    /// <summary>
    /// Llamadas al microservicio de WhatsApp (WhatsAppWeb), publicado bajo {SERVICE_URL}/service/.
    /// </summary>
    public static class WhatsAppGateway
    {
        public static async Task<SendDataWhastAppModel> CallAsync(
            IHttpClientFactory factory, HttpMethod method, string path, object body, CancellationToken ct)
        {
            var result = new SendDataWhastAppModel();
            var baseUrl = Environment.GetEnvironmentVariable("SERVICE_URL");
            if (string.IsNullOrWhiteSpace(baseUrl))
            {
                result.Status = false;
                result.Message = "SERVICE_URL no está configurada.";
                return result;
            }

            try
            {
                using var request = new HttpRequestMessage(method, $"{baseUrl.TrimEnd('/')}/service/{path}");
                if (body != null) request.Content = JsonContent.Create(body);

                var response = await factory.CreateClient().SendAsync(request, ct);
                result.Response = await response.Content.ReadAsStringAsync(ct);
                result.Status = response.IsSuccessStatusCode;
                result.Message = response.IsSuccessStatusCode ? "Obtencion exitosa" : $"El servicio de WhatsApp respondió {(int)response.StatusCode}";
            }
            catch (HttpRequestException)
            {
                result.Status = false;
                result.Message = "No se pudo conectar con el servicio de WhatsApp.";
            }
            return result;
        }
    }
}
