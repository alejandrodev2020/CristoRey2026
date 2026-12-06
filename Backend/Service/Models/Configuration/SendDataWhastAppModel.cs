using Service.Models.Shared;

namespace Service.Models.Configuration
{
    public class SendDataWhastAppModel : ResponseGenericModel
    {
        /// <summary>Cuerpo JSON devuelto por el servicio de WhatsApp.</summary>
        public string Response { get; set; }
    }
}
