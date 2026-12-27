using Microsoft.Extensions.Logging.Abstractions;
using PdfSharp.Pdf.IO;
using Service.Common.ClinicalRecords;
using Service.Middleware;
using Service.Models.Doctor;
using Service.Models.Patient;
using Service.Models.PatientClinicalRecord;
using Service.Processes.Reports;
using Service.Query.DoctorQuery;
using Service.Query.PatientClinicalRecordQuery;
using Service.Query.PatientQuery;
using Service.Query.ToothQuery;
using SkiaSharp;
using System.Reflection;
using Xunit;

namespace ClinicalRecords.Tests;

public class ClinicalRecordPdfTests
{
    private const string CloudUrl = "https://res.cloudinary.com/test/image/upload/v1/CRISTOREY2026/a.jpg";

    [Fact]
    public async Task Pdf_includes_only_the_doctors_data_and_survives_an_unreadable_photo()
    {
        var data = new Data();
        var http = new Http();
        var pdf = await Run(data, http, doctorId: 10);

        using var document = PdfReader.Open(new MemoryStream(pdf), PdfDocumentOpenMode.Import);
        Assert.True(document.PageCount > 1);
        Assert.Equal(new[] { "https://res.cloudinary.com/test/image/upload/c_limit,w_1000,h_1000,q_auto,f_jpg/v1/CRISTOREY2026/a.jpg" }, http.Requests);
        Assert.All(data.DoctorIds, id => Assert.Equal(10, id));

        // Para revisar el resultado a la vista.
        if (Environment.GetEnvironmentVariable("CLINICAL_PDF_OUTPUT") is { Length: > 0 } path) File.WriteAllBytes(path, pdf);
    }

    [Fact]
    public async Task Pdf_of_a_patient_of_another_doctor_is_not_found() =>
        await Assert.ThrowsAsync<NotFoundException>(() => Run(new Data(), new Http(), doctorId: 20));

    [Fact]
    public void Pdf_can_be_created_without_histories_or_optional_data()
    {
        var pdf = new ClinicalRecordPdfRenderer().Render(new ClinicalRecordPdfModel
        { Patient = new PatientModel(), Doctor = new DoctorModel(), PrintedAtUtc = DateTime.UtcNow });
        Assert.StartsWith("%PDF-", System.Text.Encoding.ASCII.GetString(pdf, 0, 5));
    }

    [Fact]
    public void Photos_are_reduced_and_converted_to_jpeg()
    {
        var image = ClinicalRecordPhotoLoader.ToJpeg(Picture(3000, 1500, SKEncodedImageFormat.Webp, "WebP"))!;
        Assert.Equal((1000, 500), (image.Width, image.Height));
        Assert.Equal(new byte[] { 255, 216, 255 }, image.Jpeg.Take(3));
        Assert.Null(ClinicalRecordPhotoLoader.ToJpeg("no es una imagen"u8.ToArray()));
    }

    private static Task<byte[]> Run(Data data, Http http, int doctorId)
    {
        var patients = Proxy<IPatientQueryRepository>(data);
        var records = Proxy<IPatientClinicalRecordQueryRepository>(data);
        var handler = new GetPatientClinicalRecordPdfQueryHandler(new CurrentDoctor(doctorId), Proxy<IDoctorQueryRepository>(data), patients,
            Proxy<IClinicalHistoryToothQueryRepository>(data), records,
            new ClinicalRecordPhotoLoader(http, records, NullLogger<ClinicalRecordPhotoLoader>.Instance), new ClinicalRecordPdfRenderer());
        var query = new GetPatientClinicalRecordPdfQuery();
        query.setPatientId(100);
        return handler.Handle(query, default);
    }

    private static byte[] Picture(int width, int height, SKEncodedImageFormat format, string text)
    {
        using var bitmap = new SKBitmap(width, height);
        using var canvas = new SKCanvas(bitmap);
        canvas.Clear(new SKColor(90, 140, 200));
        using var paint = new SKPaint { Color = SKColors.White, TextSize = height / 5f };
        canvas.DrawText(text, width / 10f, height / 2f, paint);
        using var image = SKImage.FromBitmap(bitmap);
        return image.Encode(format, 80).ToArray();
    }

    private static T Proxy<T>(Data data) where T : class
    {
        var proxy = DispatchProxy.Create<T, Repository>();
        ((Repository)(object)proxy).Data = data;
        return proxy;
    }

    private sealed class CurrentDoctor(int id) : IClinicalRecordDoctor
    {
        public (int DoctorId, int UserId) GetCurrent() => (id, id + 1000);
    }

    public class Repository : DispatchProxy
    {
        public Data Data = null!;
        protected override object? Invoke(MethodInfo? method, object?[]? args) => Data.Get(method!.Name, args!);
    }

    public class Data
    {
        public readonly List<int> DoctorIds = new();

        private static readonly List<PatientClinicalRecordFileModel> Files = new()
        {
            File(1, 71, "image/jpeg", CloudUrl), File(2, 71, "image/webp", null), File(3, null, "image/png", null), File(4, 71, "application/pdf", null)
        };

        private static PatientClinicalRecordFileModel File(int id, int? history, string type, string? url) => new()
        { Id = id, PatientClinicalRecordId = 5, ClinicalHistoryId = history, FileName = $"archivo-{id}", ContentType = type, Url = url,
          CreatedAt = new DateTime(2026, 12, 27, 14, 0, 0, DateTimeKind.Utc) };

        public object? Get(string method, object?[] args)
        {
            switch (method)
            {
                case nameof(IPatientQueryRepository.GetPatientById):
                    return new PatientModel { Id = 100, FirstName = "María", LastName = "Núñez Peña", Ci = "1234567", Phone = "70000000", Ubication = "Montero" };
                case nameof(IDoctorQueryRepository.GetDoctorByAuthUserId):
                    return new DoctorModel { Id = 10, FirstName = "Doctor", LastName = "Prueba", Specialty = "Ortodoncia", Phone = "71111111" };
                case nameof(IClinicalHistoryToothQueryRepository.GetByPatientId):
                    return new[] { 11, 18, 26, 36 }.Select((code, i) => new ClinicalHistoryToothModel
                    { ClinicalHistoryId = 71, ToothCode = code, ConditionId = i + 1, Procedure = "Obturación", Surface = "Oclusal", Notes = "Control en 6 meses" }).ToArray();
                case nameof(IPatientQueryRepository.GetListClinicalHistoryByPatientId):
                    DoctorIds.Add((int)args[1]!);
                    return new GetListClinicalHistoryByPatientIdModel
                    {
                        ClinicalHistorys = (int)args[1]! != 10 ? new List<ClinicalHistoryModel?>() : new List<ClinicalHistoryModel?>
                        {
                            History(70, 1, "Limpieza", string.Join(" ", Enumerable.Repeat("Observación extensa que debe continuar en la hoja siguiente.", 180))),
                            History(71, 2, "Dolor en molar", "Se indicó analgésico.\nVolver en una semana.")
                        }
                    };
                case nameof(IPatientClinicalRecordQueryRepository.GetListAsync):
                    DoctorIds.Add((int)args[0]!);
                    return Task.FromResult<IReadOnlyList<PatientClinicalRecordModel>>((int)args[0]! == 10
                        ? new[] { new PatientClinicalRecordModel { Id = 5, PatientId = 100, DoctorId = 10 } } : Array.Empty<PatientClinicalRecordModel>());
                case nameof(IPatientClinicalRecordQueryRepository.GetFilesAsync):
                    DoctorIds.Add((int)args[1]!);
                    return Task.FromResult<IReadOnlyList<PatientClinicalRecordFileModel>>(Files);
                case nameof(IPatientClinicalRecordQueryRepository.GetFileOwnedAsync):
                    lock (DoctorIds) DoctorIds.Add((int)args[2]!);
                    return Task.FromResult<ClinicalRecordFileDownload?>(new ClinicalRecordFileDownload
                    { Data = (int)args[1]! == 3 ? new byte[] { 1, 2, 3 } : Picture(900, 1600, SKEncodedImageFormat.Webp, "Base") });
                default: throw new NotSupportedException(method);
            }
        }

        private static ClinicalHistoryModel History(int id, int status, string motive, string observations) => new()
        { Id = id, PatientId = 100, StatusId = status, Motive = motive, Diagnostic = "Caries", Observations = observations, TotalCost = 1250.5m,
          WasPaid = status == 2, DateQuery = new DateTime(2026, 12, id - 50, 1, 30, 0, DateTimeKind.Utc) };
    }

    private sealed class Http : HttpMessageHandler, IHttpClientFactory
    {
        public readonly List<string> Requests = new();
        public HttpClient CreateClient(string name) => new(this, disposeHandler: false);
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Requests.Add(request.RequestUri!.AbsoluteUri);
            return Task.FromResult(new HttpResponseMessage { Content = new ByteArrayContent(Picture(1000, 700, SKEncodedImageFormat.Jpeg, "Cloudinary")) });
        }
    }
}
