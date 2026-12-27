using Dapper;
using Npgsql;
using Resources.Data.Query.Repository;
using Service.Models.PatientClinicalRecord;
using Service.Query.PatientClinicalRecordQuery;

namespace Data.Query.Repository
{
    public class PatientClinicalRecordQueryRepository : BaseQueryRepository, IPatientClinicalRecordQueryRepository
    {
        public PatientClinicalRecordQueryRepository(string connectionString) : base(connectionString) { }

        private const string RecordColumns = """
            r."nPatientClinicalRecordId" AS "Id", r."nPatientId" AS "PatientId",
            r."nDoctorId" AS "DoctorId", r."dCreate" AS "CreatedAt"
            """;
        private const string FileColumns = """
            f."nPatientClinicalRecordFileId" AS "Id", f."nPatientClinicalRecordId" AS "PatientClinicalRecordId",
            f."nClinicalHistoryId" AS "ClinicalHistoryId", f."sFileName" AS "FileName",
            f."sContentType" AS "ContentType", f."nSize" AS "Size", f."sUrl" AS "Url", f."dCreate" AS "CreatedAt"
            """;
        private const string OwnedFileJoin = """
            FROM "PatientClinicalRecordFile" f
            INNER JOIN "PatientClinicalRecord" r ON r."nPatientClinicalRecordId" = f."nPatientClinicalRecordId"
            WHERE r."nPatientClinicalRecordId" = @RecordId AND r."nDoctorId" = @DoctorId
              AND r."bStatus" = TRUE AND f."bStatus" = TRUE
            """;

        public async Task<IReadOnlyList<PatientClinicalRecordModel>> GetListAsync(int doctorId, int? patientId, int offset, int limit, CancellationToken ct)
        {
            var sql = "SELECT " + RecordColumns + """

                FROM "PatientClinicalRecord" r WHERE r."nDoctorId" = @DoctorId AND r."bStatus" = TRUE
                AND (@PatientId IS NULL OR r."nPatientId" = @PatientId)
                ORDER BY r."nPatientClinicalRecordId" DESC LIMIT @Limit OFFSET @Offset
                """;
            await using var connection = new NpgsqlConnection(_connectionString);
            return (await connection.QueryAsync<PatientClinicalRecordModel>(new CommandDefinition(sql,
                new { DoctorId = doctorId, PatientId = patientId, Offset = offset, Limit = limit }, cancellationToken: ct))).ToList();
        }

        public async Task<PatientClinicalRecordModel?> GetOwnedAsync(int recordId, int doctorId, CancellationToken ct)
        {
            var sql = "SELECT " + RecordColumns + """

                FROM "PatientClinicalRecord" r
                WHERE r."nPatientClinicalRecordId" = @RecordId AND r."nDoctorId" = @DoctorId AND r."bStatus" = TRUE
                """;
            await using var connection = new NpgsqlConnection(_connectionString);
            return await connection.QuerySingleOrDefaultAsync<PatientClinicalRecordModel>(new CommandDefinition(sql,
                new { RecordId = recordId, DoctorId = doctorId }, cancellationToken: ct));
        }

        public async Task<IReadOnlyList<PatientClinicalRecordFileModel>> GetFilesAsync(int recordId, int doctorId, int? clinicalHistoryId, int offset, int limit, CancellationToken ct)
        {
            var sql = "SELECT " + FileColumns + "\n" + OwnedFileJoin + """

                AND (@ClinicalHistoryId IS NULL OR f."nClinicalHistoryId" = @ClinicalHistoryId)
                ORDER BY f."nPatientClinicalRecordFileId" DESC LIMIT @Limit OFFSET @Offset
                """;
            await using var connection = new NpgsqlConnection(_connectionString);
            return (await connection.QueryAsync<PatientClinicalRecordFileModel>(new CommandDefinition(sql,
                new { RecordId = recordId, DoctorId = doctorId, ClinicalHistoryId = clinicalHistoryId, Offset = offset, Limit = limit }, cancellationToken: ct))).ToList();
        }

        public async Task<ClinicalRecordFileDownload?> GetFileOwnedAsync(int recordId, int fileId, int doctorId, CancellationToken ct)
        {
            var sql = "SELECT " + FileColumns + """
                , f."sData" AS "Data"
                """ + "\n" + OwnedFileJoin + " AND f.\"nPatientClinicalRecordFileId\" = @FileId";
            await using var connection = new NpgsqlConnection(_connectionString);
            return await connection.QuerySingleOrDefaultAsync<ClinicalRecordFileDownload>(new CommandDefinition(sql,
                new { RecordId = recordId, FileId = fileId, DoctorId = doctorId }, cancellationToken: ct));
        }
    }
}
