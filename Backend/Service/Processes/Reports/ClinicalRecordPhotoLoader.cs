using Microsoft.Extensions.Logging;
using Service.Models.PatientClinicalRecord;
using Service.Query.PatientClinicalRecordQuery;
using SkiaSharp;

namespace Service.Processes.Reports
{
    public interface IClinicalRecordPhotoLoader
    {
        Task<IReadOnlyList<ClinicalRecordPdfPhoto>> LoadAsync(IReadOnlyList<PatientClinicalRecordFileModel> files, int doctorId, CancellationToken ct);
    }

    /// <summary>Lee las fotos de Cloudinary o de la base y las deja en JPEG liviano, listas para el PDF.</summary>
    public class ClinicalRecordPhotoLoader : IClinicalRecordPhotoLoader
    {
        private const int MaxSide = 1000;
        private const int Parallelism = 6;
        private static readonly TimeSpan PhotoTimeout = TimeSpan.FromSeconds(20);

        private readonly IHttpClientFactory _http;
        private readonly IPatientClinicalRecordQueryRepository _records;
        private readonly ILogger<ClinicalRecordPhotoLoader> _logger;

        public ClinicalRecordPhotoLoader(IHttpClientFactory http, IPatientClinicalRecordQueryRepository records, ILogger<ClinicalRecordPhotoLoader> logger)
        { _http = http; _records = records; _logger = logger; }

        public async Task<IReadOnlyList<ClinicalRecordPdfPhoto>> LoadAsync(IReadOnlyList<PatientClinicalRecordFileModel> files, int doctorId, CancellationToken ct)
        {
            var photos = new ClinicalRecordPdfPhoto[files.Count];
            await Parallel.ForEachAsync(Enumerable.Range(0, files.Count),
                new ParallelOptions { MaxDegreeOfParallelism = Parallelism, CancellationToken = ct },
                async (i, token) => photos[i] = new ClinicalRecordPdfPhoto(files[i], await LoadOneAsync(files[i], doctorId, token)));
            return photos;
        }

        // Una foto que falla no debe impedir imprimir el expediente: el PDF indica que no está disponible.
        private async Task<ReportImage?> LoadOneAsync(PatientClinicalRecordFileModel file, int doctorId, CancellationToken ct)
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(PhotoTimeout);
            try
            {
                byte[]? data;
                if (file.Url != null)
                {
                    // Cloudinary entrega la foto ya reducida y convertida a JPEG.
                    var url = file.Url.Replace("/image/upload/", $"/image/upload/c_limit,w_{MaxSide},h_{MaxSide},q_auto,f_jpg/");
                    using var client = _http.CreateClient();
                    data = await client.GetByteArrayAsync(url, timeout.Token);
                }
                else
                    data = (await _records.GetFileOwnedAsync(file.PatientClinicalRecordId, file.Id, doctorId, timeout.Token))?.Data;

                var image = data == null ? null : ToJpeg(data);
                if (image == null) _logger.LogWarning("La foto clínica {FileId} no se pudo leer para el PDF.", file.Id);
                return image;
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                _logger.LogWarning(ex, "La foto clínica {FileId} no se pudo obtener para el PDF.", file.Id);
                return null;
            }
        }

        public static ReportImage? ToJpeg(byte[] data)
        {
            using var stream = new MemoryStream(data, writable: false);
            using var codec = SKCodec.Create(stream);
            if (codec == null) return null;
            using var source = SKBitmap.Decode(codec);
            if (source == null) return null;

            // Las fotos de teléfono pueden venir giradas, con la orientación solo en el EXIF.
            var degrees = codec.EncodedOrigin switch
            {
                SKEncodedOrigin.BottomRight => 180,
                SKEncodedOrigin.RightTop => 90,
                SKEncodedOrigin.LeftBottom => 270,
                _ => 0
            };
            var scale = Math.Min(1f, (float)MaxSide / Math.Max(source.Width, source.Height));
            var drawnWidth = Math.Max(1, (int)(source.Width * scale));
            var drawnHeight = Math.Max(1, (int)(source.Height * scale));
            var (width, height) = degrees % 180 == 0 ? (drawnWidth, drawnHeight) : (drawnHeight, drawnWidth);

            using var surface = SKSurface.Create(new SKImageInfo(width, height, SKColorType.Rgba8888, SKAlphaType.Premul));
            var canvas = surface.Canvas;
            canvas.Clear(SKColors.White); // JPEG no tiene transparencia
            canvas.Translate(width / 2f, height / 2f);
            canvas.RotateDegrees(degrees);
            using var paint = new SKPaint { FilterQuality = SKFilterQuality.High };
            canvas.DrawBitmap(source, SKRect.Create(-drawnWidth / 2f, -drawnHeight / 2f, drawnWidth, drawnHeight), paint);
            using var snapshot = surface.Snapshot();
            using var jpeg = snapshot.Encode(SKEncodedImageFormat.Jpeg, 82);
            return new ReportImage(jpeg.ToArray(), width, height);
        }
    }
}
