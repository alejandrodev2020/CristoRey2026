using Data.Command.Contexts;
using Data.Command.Repository;
using Domain.Entities.PatientAggregate;
using Domain.Entities.PatientClinicalRecordAggregate;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Service.Command.PatientClinicalRecordAggregate;
using Service.Common.ClinicalRecords;
using Service.Middleware;
using Service.Models.PatientClinicalRecord;
using Service.Query.PatientClinicalRecordQuery;
using Service.Query.DoctorQuery;
using Service.Models.Doctor;
using System.Reflection;
using System.Security.Claims;
using System.Text.Json;
using Xunit;

namespace ClinicalRecords.Tests;

public class ClinicalRecordTests
{
    private static DbContexts Context(SaveChangesInterceptor? interceptor = null)
    {
        var options = new DbContextOptionsBuilder<DbContexts>().UseInMemoryDatabase(Guid.NewGuid().ToString());
        if (interceptor != null) options.AddInterceptors(interceptor);
        return new DbContexts(options.Options, null!, null!);
    }

    private static PatientClinicalRecordCommandHandlers Handler(DbContexts context, Images images, int doctorId = 10) =>
        new(new PatientClinicalRecordRepository(context), new CurrentDoctor(doctorId), images,
            NullLogger<PatientClinicalRecordCommandHandlers>.Instance);

    private static async Task<PatientClinicalRecord> Record(DbContexts context, int patientId = 100, int doctorId = 10)
    {
        var record = PatientClinicalRecord.CreateRecord(patientId, doctorId, doctorId + 1000);
        context.PatientClinicalRecord.Add(record);
        await context.SaveChangesAsync();
        return record;
    }

    private static UploadPatientClinicalRecordFileCommand Upload(int recordId, byte[]? data = null)
    {
        var command = new UploadPatientClinicalRecordFileCommand
        { FileName = "examen.pdf", ContentType = "application/pdf", Data = data ?? "%PDF-1.7 sample"u8.ToArray() };
        command.setId(recordId);
        return command;
    }

    [Fact]
    public void Relational_model_has_unique_pair_optional_history_and_bytea()
    {
        using var context = new DbContexts(new DbContextOptionsBuilder<DbContexts>()
            .UseNpgsql("Host=localhost;Database=unused;Username=unused").Options, null!, null!);
        var record = context.Model.FindEntityType(typeof(PatientClinicalRecord))!;
        Assert.Contains(record.GetIndexes(), i => i.IsUnique && i.Properties.Select(p => p.Name)
            .SequenceEqual(new[] { "PatientId", "DoctorId" }));
        Assert.Equal(2, record.GetForeignKeys().Count());
        var file = context.Model.FindEntityType(typeof(PatientClinicalRecordFile))!;
        Assert.Equal("bytea", file.FindProperty("Data")!.GetColumnType());
        Assert.True(file.FindProperty("ClinicalHistoryId")!.IsNullable);
        Assert.All(file.GetForeignKeys(), fk => Assert.Equal(DeleteBehavior.Restrict, fk.DeleteBehavior));
        var sql = context.Database.GenerateCreateScript();
        Assert.Contains("CK_PatientClinicalRecordFile_Storage", sql);
    }

    [Fact]
    public void Migration_only_adds_the_two_new_tables_and_can_be_reversed()
    {
        using var context = new DbContexts(new DbContextOptionsBuilder<DbContexts>()
            .UseNpgsql("Host=localhost;Database=unused;Username=unused").Options, null!, null!);
        var migrator = context.GetService<IMigrator>();
        var up = migrator.GenerateScript("20261214023243_AddAppointmentAutoReminder", "20261227042533_AddPatientClinicalRecords");
        Assert.Equal(2, up.Split("CREATE TABLE").Length - 1);
        Assert.DoesNotContain("UPDATE \"AuthRole\"", up);
        Assert.DoesNotContain("ALTER TABLE \"ClinicalHistory\"", up);
        var down = migrator.GenerateScript("20261227042533_AddPatientClinicalRecords", "20261214023243_AddAppointmentAutoReminder");
        Assert.Contains("DROP TABLE \"PatientClinicalRecordFile\"", down);
        Assert.Contains("DROP TABLE \"PatientClinicalRecord\"", down);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void Requires_an_authenticated_active_doctor(bool authenticated)
    {
        var lookup = DispatchProxy.Create<IDoctorQueryRepository, DoctorLookup>();
        var http = new HttpContextAccessor { HttpContext = new DefaultHttpContext() };
        http.HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity(
            new[] { new Claim(ClaimTypes.NameIdentifier, "1010") }, authenticated ? "test" : null));
        var doctor = new ClinicalRecordDoctor(http, lookup);
        if (!authenticated)
            Assert.Throws<UnauthorizedAccessException>(() => doctor.GetCurrent());
        else
        {
            Assert.Throws<ClinicalRecordForbiddenException>(() => doctor.GetCurrent());
            var profile = new DoctorModel { Id = 10, IsActive = false };
            ((DoctorLookup)(object)lookup).Doctor = profile;
            Assert.Throws<ClinicalRecordForbiddenException>(() => doctor.GetCurrent());
            profile.IsActive = true;
            Assert.Equal((10, 1010), doctor.GetCurrent());
        }
    }

    [Fact]
    public async Task Documents_can_be_uploaded_without_an_appointment_and_metadata_has_no_bytes()
    {
        using var context = Context();
        var record = await Record(context);
        var images = new Images();
        var command = Upload(record.Id);
        var result = await Handler(context, images).Handle(command, default);
        var file = await context.PatientClinicalRecordFile.SingleAsync();
        Assert.Null(file.ClinicalHistoryId);
        Assert.Equal(command.Data, file.Data);
        Assert.Null(file.CloudinaryPublicId);
        Assert.Equal(0, images.Uploads);
        Assert.DoesNotContain("Data", JsonSerializer.Serialize(result));
        Assert.Null(result.Url);
    }

    [Fact]
    public async Task Another_doctor_cannot_upload_or_delete_files_in_the_record()
    {
        using var context = Context();
        var record = await Record(context);
        var images = new Images();
        var owner = Handler(context, images);
        var file = await owner.Handle(Upload(record.Id), default);
        var other = Handler(context, images, 20);
        await Assert.ThrowsAsync<NotFoundException>(() => other.Handle(Upload(record.Id), default));
        var delete = new DeletePatientClinicalRecordFileCommand();
        delete.setId(record.Id, file.Id);
        await Assert.ThrowsAsync<NotFoundException>(() => other.Handle(delete, default));
        Assert.Single(context.PatientClinicalRecordFile);
        Assert.Equal(0, images.Deletes);
    }

    [Fact]
    public async Task The_same_patient_has_independent_records_for_two_doctors()
    {
        using var context = Context();
        var first = await Record(context, 100, 10);
        var second = await Record(context, 100, 20);
        var images = new Images();
        var firstFile = await Handler(context, images, 10).Handle(Upload(first.Id), default);
        var secondFile = await Handler(context, images, 20).Handle(Upload(second.Id), default);
        Assert.NotEqual(first.Id, second.Id);
        Assert.NotEqual(firstFile.Id, secondFile.Id);
        var repository = new PatientClinicalRecordRepository(context);
        Assert.NotNull(await repository.FindFileOwnedAsync(first.Id, firstFile.Id, 10, default));
        Assert.NotNull(await repository.FindFileOwnedAsync(second.Id, secondFile.Id, 20, default));
        Assert.Null(await repository.FindFileOwnedAsync(first.Id, secondFile.Id, 10, default));
        Assert.Null(await repository.FindFileOwnedAsync(second.Id, firstFile.Id, 20, default));
    }

    [Theory]
    [InlineData(100, 20)]
    [InlineData(200, 10)]
    public async Task Cannot_link_a_history_of_another_doctor_or_patient(int patientId, int doctorId)
    {
        using var context = Context();
        var record = await Record(context);
        var history = ClinicalHistory.CreateClinicalHistory(DateTime.UtcNow, "Consulta", "Diagnóstico", "", 0, false);
        context.ClinicalHistory.Add(history);
        context.Entry(history).Property(h => h.PatientId).CurrentValue = patientId;
        context.Entry(history).Property(h => h.DoctorId).CurrentValue = doctorId;
        await context.SaveChangesAsync();
        var command = Upload(record.Id);
        command.ClinicalHistoryId = history.Id;
        await Assert.ThrowsAsync<NotFoundException>(() => Handler(context, new Images()).Handle(command, default));
        Assert.Empty(context.PatientClinicalRecordFile);
    }

    [Fact]
    public async Task Can_link_a_history_of_the_same_doctor_and_patient()
    {
        using var context = Context();
        var record = await Record(context);
        var history = ClinicalHistory.CreateClinicalHistory(DateTime.UtcNow, "Consulta", "Diagnóstico", "", 0, false);
        context.ClinicalHistory.Add(history);
        context.Entry(history).Property(h => h.PatientId).CurrentValue = record.PatientId;
        context.Entry(history).Property(h => h.DoctorId).CurrentValue = record.DoctorId;
        await context.SaveChangesAsync();
        var command = Upload(record.Id);
        command.ClinicalHistoryId = history.Id;
        var file = await Handler(context, new Images()).Handle(command, default);
        Assert.Equal(history.Id, file.ClinicalHistoryId);
    }

    [Fact]
    public async Task Images_are_stored_in_cloudinary_without_database_bytes()
    {
        using var context = Context();
        var record = await Record(context);
        var images = new Images();
        // Deliberately misleading MIME and extension: routing follows the raster signature.
        var command = Upload(record.Id, new byte[] { 137, 80, 78, 71, 13, 10, 26, 10, 1 });
        var result = await Handler(context, images).Handle(command, default);
        var file = await context.PatientClinicalRecordFile.SingleAsync();
        Assert.Equal(Images.Url, file.Url);
        Assert.Equal(Images.Url, result.Url);
        Assert.Equal((10, 100), images.Owner);
        Assert.Equal("image/png", file.ContentType);
        Assert.Null(file.Data);
        Assert.Equal("private-image", file.CloudinaryPublicId);
        Assert.Equal(1, images.Uploads);
    }

    [Fact]
    public async Task Images_are_stored_in_the_database_when_cloudinary_is_not_configured()
    {
        using var context = Context();
        var record = await Record(context);
        var images = new Images { IsConfigured = false };
        var command = Upload(record.Id, new byte[] { 255, 216, 255, 0 });
        var result = await Handler(context, images).Handle(command, default);
        var file = await context.PatientClinicalRecordFile.SingleAsync();
        Assert.Equal(command.Data, file.Data);
        Assert.Null(file.Url);
        Assert.Null(result.Url);
        Assert.Equal(0, images.Uploads);
    }

    [Fact]
    public async Task Image_is_cleaned_up_when_database_save_fails()
    {
        var failure = new SaveFailure();
        using var context = Context(failure);
        var record = await Record(context);
        failure.Fail = true;
        var images = new Images();
        await Assert.ThrowsAsync<DbUpdateException>(() => Handler(context, images).Handle(
            Upload(record.Id, new byte[] { 255, 216, 255, 0 }), default));
        Assert.Equal(1, images.Uploads);
        Assert.Equal(1, images.Deletes);
    }

    [Fact]
    public async Task Failed_cloud_deletion_keeps_the_row_for_retry()
    {
        using var context = Context();
        var record = await Record(context);
        var images = new Images();
        var handler = Handler(context, images);
        var file = await handler.Handle(Upload(record.Id, new byte[] { 255, 216, 255, 0 }), default);
        var delete = new DeletePatientClinicalRecordFileCommand();
        delete.setId(record.Id, file.Id);
        images.FailDelete = true;
        await Assert.ThrowsAsync<InvalidOperationException>(() => handler.Handle(delete, default));
        Assert.Single(context.PatientClinicalRecordFile);
        images.FailDelete = false;
        await handler.Handle(delete, default);
        Assert.Empty(context.PatientClinicalRecordFile);
    }

    [Theory]
    [InlineData(20)]
    [InlineData(10)]
    public async Task Read_list_and_download_are_scoped_to_authenticated_doctor(int doctorId)
    {
        var repository = new QueryRepository();
        var handlers = new PatientClinicalRecordQueryHandlers(repository, new CurrentDoctor(doctorId));
        var get = new GetPatientClinicalRecordByIdQuery();
        get.setId(1);
        var list = new GetListPatientClinicalRecordFileQuery();
        list.setId(1);
        var download = new DownloadPatientClinicalRecordFileQuery();
        download.setId(1, 2);
        if (doctorId == 20)
        {
            await Assert.ThrowsAsync<NotFoundException>(() => handlers.Handle(get, default));
            await Assert.ThrowsAsync<NotFoundException>(() => handlers.Handle(list, default));
            await Assert.ThrowsAsync<NotFoundException>(() => handlers.Handle(download, default));
        }
        else
        {
            Assert.Equal(1, (await handlers.Handle(get, default)).Id);
            await handlers.Handle(list, default);
            Assert.Equal(Images.Url, (await handlers.Handle(download, default)).Url);
        }
        await handlers.Handle(new GetListPatientClinicalRecordQuery(), default);
        Assert.All(repository.DoctorIds, id => Assert.Equal(doctorId, id));
    }

    [Fact]
    public void File_validation_rejects_empty_oversized_and_spoofed_images()
    {
        Assert.Throws<ArgumentException>(() => ClinicalRecordFileValidation.Validate("a.pdf", null, Array.Empty<byte>()));
        Assert.Throws<ArgumentException>(() => ClinicalRecordFileValidation.Validate("a.pdf", null, new byte[ClinicalRecordFileValidation.MaxFileSize + 1]));
        Assert.Throws<ArgumentException>(() => ClinicalRecordFileValidation.Validate("a.png", "image/png", "not an image"u8.ToArray()));
        Assert.Throws<ArgumentException>(() => ClinicalRecordFileValidation.Validate("bad\nname.pdf", null, "pdf"u8.ToArray()));
    }

    private sealed class CurrentDoctor(int id) : IClinicalRecordDoctor
    {
        public (int DoctorId, int UserId) GetCurrent() => (id, id + 1000);
    }

    public class DoctorLookup : DispatchProxy
    {
        public DoctorModel? Doctor;
        protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) =>
            targetMethod?.Name == nameof(IDoctorQueryRepository.GetDoctorByAuthUserId)
                ? Doctor : throw new NotSupportedException();
    }

    private sealed class Images : IClinicalRecordImageService
    {
        public const string Url = "https://res.cloudinary.com/test/image.png";
        public int Uploads, Deletes;
        public (int DoctorId, int PatientId) Owner;
        public bool IsConfigured { get; init; } = true;
        public bool FailDelete;
        public Task<ClinicalRecordImage> UploadAsync(int doctorId, int patientId, byte[] data, CancellationToken ct)
        { Uploads++; Owner = (doctorId, patientId); return Task.FromResult(new ClinicalRecordImage(Url, "private-image")); }
        public Task DeleteAsync(string publicId, CancellationToken ct)
        { Deletes++; if (FailDelete) throw new InvalidOperationException(); return Task.CompletedTask; }
    }

    private sealed class SaveFailure : SaveChangesInterceptor
    {
        public bool Fail;
        public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData eventData,
            InterceptionResult<int> result, CancellationToken cancellationToken = default)
        { if (Fail) throw new DbUpdateException("Simulated database failure"); return ValueTask.FromResult(result); }
    }

    private sealed class QueryRepository : IPatientClinicalRecordQueryRepository
    {
        public List<int> DoctorIds { get; } = new();
        public Task<PatientClinicalRecordModel?> GetOwnedAsync(int recordId, int doctorId, CancellationToken ct)
        {
            DoctorIds.Add(doctorId);
            return Task.FromResult(doctorId == 10 ? new PatientClinicalRecordModel { Id = recordId, DoctorId = 10 } : null);
        }
        public Task<IReadOnlyList<PatientClinicalRecordModel>> GetListAsync(int doctorId, int? patientId, int offset, int limit, CancellationToken ct)
        { DoctorIds.Add(doctorId); return Task.FromResult<IReadOnlyList<PatientClinicalRecordModel>>(Array.Empty<PatientClinicalRecordModel>()); }
        public Task<IReadOnlyList<PatientClinicalRecordFileModel>> GetFilesAsync(int recordId, int doctorId, int? historyId, int offset, int limit, CancellationToken ct)
        { DoctorIds.Add(doctorId); return Task.FromResult<IReadOnlyList<PatientClinicalRecordFileModel>>(Array.Empty<PatientClinicalRecordFileModel>()); }
        public Task<ClinicalRecordFileDownload?> GetFileOwnedAsync(int recordId, int fileId, int doctorId, CancellationToken ct)
        {
            DoctorIds.Add(doctorId);
            return Task.FromResult(doctorId == 10 ? new ClinicalRecordFileDownload
            { Id = fileId, Url = Images.Url } : null);
        }
    }
}
