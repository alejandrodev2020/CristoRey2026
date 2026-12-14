using MediatR;
using Microsoft.Extensions.Caching.Memory;
using Service.Models.Options;
using Service.UtilsAggregate;

namespace Service.Query.OptionsQuery
{
    public class GetListOptionsQueryHandler : IRequestHandler<GetListOptionsQuery, IEnumerable<OptionsModel>>
    {
        private readonly IOptionsQueryRepository _repository;
        private readonly IMemoryCache _cache;

        public GetListOptionsQueryHandler(
            IOptionsQueryRepository repository,
            IMemoryCache cache)
        {
            _repository = repository;
            _cache = cache;
        }

        public async Task<IEnumerable<OptionsModel>> Handle(GetListOptionsQuery request, CancellationToken cancellationToken)
        {
            var record = string.IsNullOrWhiteSpace(request.Search)
                ? _repository.GetListOptionsByShopping(request.Limit,request.Page).ToList()
                : Search(request);

            var photoTasks = record.Select(async product =>
            {
                if (!request.IncludePicture || product == null || product.HasPicture != true)
                    return;

                product.Picture = await OptionsPhotoCacheHelper.GetOrCreateAsync(
                    _cache,
                    OptionsPhotoCacheHelper.OptionsKey(product.Id),
                    () => _repository.GetPhotoOptionsById(product.Id),
                    cancellationToken);
            });

            await Task.WhenAll(photoTasks);

            return record;
        }

        private List<OptionsModel> Search(GetListOptionsQuery request)
        {
            var limit = request.Limit <= 0 ? 5 : request.Limit;
            var ids = OptionsSearch.Rank(_repository.GetOptionsSearchTexts(), request.Search!)
                .Skip(Math.Max(request.Page, 0) * limit)
                .Take(limit)
                .ToList();

            if (ids.Count == 0) return new List<OptionsModel>();

            var options = _repository.GetListOptionsByIds(ids).ToDictionary(x => x.Id);
            return ids.Where(options.ContainsKey).Select(id => options[id]).ToList();
        }
    }
}
