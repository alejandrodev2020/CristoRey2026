using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Service.Common.ClinicalRecords;
using Xunit;

namespace ClinicalRecords.Tests;

// Uses the real Cloudinary account, but never the database. Skipped unless the credentials are set.
public sealed class CloudinaryFactAttribute : FactAttribute
{
    public CloudinaryFactAttribute()
    {
        var names = new[] { "Cloudinary__CloudName", "Cloudinary__ApiKey", "Cloudinary__ApiSecret" };
        if (names.Any(n => string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(n))))
            Skip = "Requiere las variables " + string.Join(", ", names) + ".";
    }
}

public class CloudinaryLiveTests
{
    [CloudinaryFact]
    public async Task Uploads_downloads_and_deletes_a_real_image()
    {
        var service = new CloudinaryClinicalRecordImageService(
            new ConfigurationBuilder().AddEnvironmentVariables().Build(),
            NullLogger<CloudinaryClinicalRecordImageService>.Instance);
        var png = Convert.FromBase64String(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");
        var image = await service.UploadAsync(0, 0, png, default);
        try
        {
            Assert.Contains("/doctor-0/paciente-0/", image.Url);
            using var http = new HttpClient();
            var downloaded = await http.GetByteArrayAsync(image.Url);
            Assert.Equal(png.Take(8), downloaded.Take(8));
        }
        finally
        {
            await service.DeleteAsync(image.PublicId, default);
        }
    }
}
