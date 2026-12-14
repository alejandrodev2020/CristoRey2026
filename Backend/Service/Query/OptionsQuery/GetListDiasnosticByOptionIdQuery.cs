using MediatR;
using Service.Models.Options;
using System.Collections.Generic;

namespace Service.Query.OptionsQuery
{
    public class GetListDiasnosticByOptionIdQuery : IRequest<IEnumerable<DiasnosticModel>>
    {
        /// <summary>false: sin las fotos en base64; se piden aparte.</summary>
        public bool IncludePicture { get; set; } = true;
        internal int Id { get; private set; }
        public void setId(int id)
        {
            Id = id;
        }
    }
}
