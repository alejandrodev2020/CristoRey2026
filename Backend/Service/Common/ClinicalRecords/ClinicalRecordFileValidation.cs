namespace Service.Common.ClinicalRecords
{
    public static class ClinicalRecordFileValidation
    {
        public const int MaxFileSize = 20 * 1024 * 1024;

        public static (string Name, string ContentType, bool IsImage) Validate(string name, string? contentType, byte[] data)
        {
            name = Path.GetFileName((name ?? "").Replace('\\', '/'));
            if (string.IsNullOrWhiteSpace(name) || name.Length > 255 || name.Any(char.IsControl))
                throw new ArgumentException("Nombre de archivo inválido.");
            if (data == null || data.Length == 0 || data.Length > MaxFileSize)
                throw new ArgumentException("El archivo debe contener entre 1 byte y 20 MiB.");

            // Detect raster images from their bytes, never from a caller-controlled extension or MIME type.
            string? imageType = null;
            if (data.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })) imageType = "image/png";
            else if (data.AsSpan().StartsWith(new byte[] { 255, 216, 255 })) imageType = "image/jpeg";
            else if (data.AsSpan().StartsWith("GIF87a"u8) || data.AsSpan().StartsWith("GIF89a"u8)) imageType = "image/gif";
            else if (data.AsSpan().StartsWith("BM"u8)) imageType = "image/bmp";
            else if (data.AsSpan().StartsWith(new byte[] { 73, 73, 42, 0 }) || data.AsSpan().StartsWith(new byte[] { 77, 77, 0, 42 })) imageType = "image/tiff";
            else if (data.Length >= 12 && data.AsSpan(0, 4).SequenceEqual("RIFF"u8) && data.AsSpan(8, 4).SequenceEqual("WEBP"u8)) imageType = "image/webp";
            if (imageType != null) return (name, imageType, true);
            if (contentType?.StartsWith("image/", StringComparison.OrdinalIgnoreCase) == true)
                throw new ArgumentException("Imagen no válida. Formatos admitidos: JPEG, PNG, GIF, BMP, TIFF y WebP.");
            return (name, data.AsSpan().StartsWith("%PDF-"u8) ? "application/pdf" : "application/octet-stream", false);
        }
    }
}
