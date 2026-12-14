using MediatR;
using Service.Models.Options;
using Service.Query.BasesQuery;

namespace Service.Query.OptionsQuery
{
    public class GetListOptionsQuery : BaseFilterQuery, IRequest<IEnumerable<OptionsModel>>
    {
        /// <summary>false: sin las fotos en base64; se piden aparte.</summary>
        public bool IncludePicture { get; set; } = true;
        public string? Search { get; set; }
    }
}
