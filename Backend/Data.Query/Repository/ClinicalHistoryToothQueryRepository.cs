using Dapper;
using Resources.Data.Query.Repository;
using Service.Query.ToothQuery;
using System.Data;

namespace Data.Query.Repository
{
    public class ClinicalHistoryToothQueryRepository : BaseQueryRepository, IClinicalHistoryToothQueryRepository
    {
        public ClinicalHistoryToothQueryRepository(string connectionString) : base(connectionString)
        {
        }

        public IEnumerable<ClinicalHistoryToothModel> GetByClinicalHistoryId(int clinicalHistoryId)
        {
            var sql = @"SELECT t.""nClinicalHistoryToothId"" AS ""Id"",
                               t.""nClinicalHistoryId""      AS ""ClinicalHistoryId"",
                               t.""nToothCode""              AS ""ToothCode"",
                               t.""nConditionId""            AS ""ConditionId"",
                               t.""sProcedure""              AS ""Procedure"",
                               t.""sSurface""                AS ""Surface"",
                               t.""sNotes""                  AS ""Notes""
                        FROM ""ClinicalHistoryTooth"" t
                        WHERE t.""nClinicalHistoryId"" = @ClinicalHistoryId
                          AND t.""bStatus"" = TRUE
                        ORDER BY t.""nToothCode""";

            return ExecutionContext(connection =>
                connection.Query<ClinicalHistoryToothModel>(sql, new { ClinicalHistoryId = clinicalHistoryId },
                    commandType: CommandType.Text).ToList());
        }

        public IEnumerable<ClinicalHistoryToothModel> GetByPatientId(int patientId)
        {
            var sql = @"SELECT t.""nClinicalHistoryToothId"" AS ""Id"",
                               t.""nClinicalHistoryId""      AS ""ClinicalHistoryId"",
                               t.""nToothCode""              AS ""ToothCode"",
                               t.""nConditionId""            AS ""ConditionId"",
                               t.""sProcedure""              AS ""Procedure"",
                               t.""sSurface""                AS ""Surface"",
                               t.""sNotes""                  AS ""Notes"",
                               c.""dDateQuery""              AS ""DateQuery"",
                               c.""sMotive""                 AS ""Motive""
                        FROM ""ClinicalHistoryTooth"" t
                        INNER JOIN ""ClinicalHistory"" c ON c.""nClinicalHistoryId"" = t.""nClinicalHistoryId""
                        WHERE c.""nPatientId"" = @PatientId
                          AND t.""bStatus"" = TRUE
                          AND COALESCE(c.""nStatusId"", 1) <> 3
                        ORDER BY c.""dDateQuery"" DESC, t.""nClinicalHistoryToothId"" DESC";

            return ExecutionContext(connection =>
                connection.Query<ClinicalHistoryToothModel>(sql, new { PatientId = patientId },
                    commandType: CommandType.Text).ToList());
        }
    }
}
