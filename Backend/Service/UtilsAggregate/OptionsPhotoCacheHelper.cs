using Microsoft.Extensions.Caching.Memory;

namespace Service.UtilsAggregate
{
    /// <summary>Fotos de sintomas, diagnosticos y tratamientos en la memoria del API.</summary>
    public static class OptionsPhotoCacheHelper
    {
        public static string OptionsKey(int id) => $"OPTIONS:PHOTO:{id}";
        public static string TratamentKey(int id) => $"TRATAMENT:PHOTO:{id}";
        public static string DiasnosticKey(int id) => $"DIASNOSTIC:PHOTO:{id}";

        public static Task<string?> GetOrCreateAsync(
            IMemoryCache cache,
            string key,
            Func<byte[]?> getPicture,
            CancellationToken cancellationToken)
        {
            if (cache.TryGetValue(key, out string? cached)) return Task.FromResult(cached);

            var picture = getPicture();
            if (picture == null || picture.Length == 0) return Task.FromResult<string?>(null);

            var base64 = Convert.ToBase64String(picture);
            cache.Set(key, base64, TimeSpan.FromHours(12));
            return Task.FromResult<string?>(base64);
        }

        public static Task SetAsync(
            IMemoryCache cache,
            string key,
            byte[]? picture,
            CancellationToken cancellationToken)
        {
            if (picture == null || picture.Length == 0) cache.Remove(key);
            else cache.Set(key, Convert.ToBase64String(picture), TimeSpan.FromHours(12));
            return Task.CompletedTask;
        }
    }
}
