using MediatR;
using Service.Models.Options;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Service.Query.OptionsQuery
{
    public class GetListTratamentByOptionIdQuery : IRequest<IEnumerable<TratamentModel>>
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
