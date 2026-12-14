using SkiaSharp;

namespace Service.UtilsAggregate
{
    public static class PictureThumbnail
    {
        private const int MaxWidth = 600;

        /// <summary>Version reducida en WebP, o null si los bytes no son una imagen legible.</summary>
        public static byte[]? Create(byte[] original)
        {
            using var bitmap = SKBitmap.Decode(original);
            if (bitmap == null) return null;

            var width = Math.Min(bitmap.Width, MaxWidth);
            var height = Math.Max(1, (int)Math.Round(bitmap.Height * (width / (double)bitmap.Width)));
            using var resized = bitmap.Resize(new SKImageInfo(width, height), SKFilterQuality.High);
            if (resized == null) return null;

            using var image = SKImage.FromBitmap(resized);
            using var data = image.Encode(SKEncodedImageFormat.Webp, 80);
            return data?.ToArray();
        }
    }
}
