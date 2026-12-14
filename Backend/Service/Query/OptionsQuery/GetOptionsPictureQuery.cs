using MediatR;
using Microsoft.Extensions.Caching.Memory;
using Service.UtilsAggregate;

namespace Service.Query.OptionsQuery
{
    public enum OptionsPictureKind { Option, Diasnostic, Tratament }

    /// <summary>Foto reducida (WebP). Version es la de la lista: si la foto cambia, cambia la clave.</summary>
    public record GetOptionsPictureQuery(OptionsPictureKind Kind, int Id, string? Version) : IRequest<byte[]?>;

    public class GetOptionsPictureQueryHandler : IRequestHandler<GetOptionsPictureQuery, byte[]?>
    {
        private readonly IOptionsQueryRepository _repository;
        private readonly IMemoryCache _cache;

        public GetOptionsPictureQueryHandler(IOptionsQueryRepository repository, IMemoryCache cache)
        {
            _repository = repository;
            _cache = cache;
        }

        public Task<byte[]?> Handle(GetOptionsPictureQuery request, CancellationToken cancellationToken)
        {
            var key = $"THUMB:{request.Kind}:{request.Id}:{request.Version}";
            if (_cache.TryGetValue(key, out byte[]? cached)) return Task.FromResult(cached);

            byte[]? original = request.Kind switch
            {
                OptionsPictureKind.Diasnostic => _repository.GetPhotoDiasnosticById(request.Id),
                OptionsPictureKind.Tratament => _repository.GetPhotoTratamentById(request.Id),
                _ => _repository.GetPhotoOptionsById(request.Id)
            };
            if (original == null || original.Length == 0) return Task.FromResult<byte[]?>(null);

            var picture = PictureThumbnail.Create(original) ?? original;
            _cache.Set(key, picture, TimeSpan.FromHours(12));
            return Task.FromResult<byte[]?>(picture);
        }
    }
}
