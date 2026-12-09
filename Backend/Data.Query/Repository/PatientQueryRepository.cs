using Dapper;
using Resources.Data.Query.Repository;
using Service.Models.Classifier;
using Service.Models.Doctor;
using Service.Models.Patient;
using Service.Query.PatientQuery;
using System.Data;

namespace Data.Query.Repository
{
    public class PatientQueryRepository : BaseQueryRepository, IPatientQueryRepository
    {
        public PatientQueryRepository(string connectionString) : base(connectionString)
        {
        }

        public IEnumerable<PatientModel> GetListPatient(int? doctorId)
        {
            const string quote = "\"";
            var sql = @"SELECT  " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sFirstName" + quote + " " + quote + "FirstName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLastName" + quote + " " + quote + "LastName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sPhone" + quote + " " + quote + "Phone" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCi" + quote + " " + quote + "Ci" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sNit" + quote + " " + quote + "Nit" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sPhoto" + quote + " " + quote + "File" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sUbication" + quote + " " + quote + "Ubication" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCompany" + quote + " " + quote + "Company" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote + " " + quote + "PatientZoneId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bHasPhoto" + quote + " " + quote + "HasPhoto" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLatitude" + quote + " " + quote + "Latitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLongitude" + quote + " " + quote + "Longitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sReference" + quote + " " + quote + "Reference" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLink" + quote + " " + quote + "Link" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCodeVerified" + quote + " " + quote + "CodeVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsVerified" + quote + " " + quote + "IsVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nDepartamentId" + quote + " " + quote + "DepartamentId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nCityId" + quote + " " + quote + "CityId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nGenderId" + quote + " " + quote + "GenderId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nDoctorId" + quote + " " + quote + "DoctorId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsActive" + quote + " " + quote + "IsActive" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nUsercode" + quote + " " + quote + "Usercode" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCreate" + quote + " " + quote + "Create" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCompDate" + quote + " " + quote + "CompDate" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "nClientZoneId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "sDescription" + quote + " " + quote + "Name" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "sDescription" + quote + " " + quote + "Description" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "bStatus" + quote + " " + quote + "IsActive" + quote +
                     " FROM " + quote + "Patient" + quote + " " + quote + "P" + quote +
                " LEFT JOIN " + quote + "ClientZone" + quote + " " + quote + "Z" + quote +
                     " ON " + quote + "Z" + quote + "." + quote + "nClientZoneId" + quote + " = " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote +
                " WHERE ( " +
                        "   " + quote + "P" + quote + "." + quote + "nDoctorId" + quote + " = @DoctorId " +
                        "   OR EXISTS ( " +
                        "       SELECT 1 FROM " + quote + "ClinicalHistory" + quote + " CH " +
                        "       WHERE CH." + quote + "nPatientId" + quote + " = " + quote + "P" + quote + "." + quote + "nPatientId" + quote +
                        "         AND CH." + quote + "nDoctorId" + quote + " = @DoctorId " +
                        "         AND CH." + quote + "nStatusId" + quote + " = 2 " +
                        "   ) " +
                        "   OR @DoctorId IS NULL " +
                        " ) ";


            var values = ExecutionContext(connection =>
            {
                var returnVale = connection.Query<PatientModel,
                                                  BaseClassifierModel,
                                                  PatientModel>(sql,(client, zone) =>
                                                  {
                                                      client.Zone = zone;
                                                      return client;
                                                  }, param: new { DoctorId = doctorId }, 
                                                  commandType: CommandType.Text, splitOn: "Id").ToList();
                return returnVale;
            });
            return values;
        }
        public byte[] GetPhoto(int id)
        {
            const string quote = "\"";
            var sql = @"SELECT  " + quote + "sPhoto" + quote + " " + quote + "File" + quote +
                         " FROM " + quote + "Doctor" + quote + " " + quote + "C" + quote +
                         "WHERE " + quote + "nDoctorId" + quote + "=" + id;

            var values = ExecutionContext(connection =>
            {
                var returnVale = connection.Query<PatientModel>(sql).SingleOrDefault();
                return returnVale;
            });
            return values.File;
        }



        public PatientModel GetPatientById(int id)
        {
            const string quote = "\"";
            var sql = @"SELECT  " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sFirstName" + quote + " " + quote + "FirstName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLastName" + quote + " " + quote + "LastName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sPhone" + quote + " " + quote + "Phone" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCi" + quote + " " + quote + "Ci" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sNit" + quote + " " + quote + "Nit" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sUbication" + quote + " " + quote + "Ubication" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote + " " + quote + "PatientZoneId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bHasPhoto" + quote + " " + quote + "HasPhoto" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCompany" + quote + " " + quote + "Company" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLatitude" + quote + " " + quote + "Latitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLongitude" + quote + " " + quote + "Longitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sReference" + quote + " " + quote + "Reference" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLink" + quote + " " + quote + "Link" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCodeVerified" + quote + " " + quote + "CodeVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsVerified" + quote + " " + quote + "IsVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nDepartamentId" + quote + " " + quote + "DepartamentId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nCityId" + quote + " " + quote + "CityId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nGenderId" + quote + " " + quote + "GenderId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nUsercode" + quote + " " + quote + "Usercode" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCreate" + quote + " " + quote + "Create" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCompDate" + quote + " " + quote + "CompDate" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsActive" + quote + " " + quote + "IsActive" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "nClientZoneId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "sDescription" + quote + " " + quote + "Name" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "sDescription" + quote + " " + quote + "Description" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "bStatus" + quote + " " + quote + "IsActive" + quote +
                     " FROM " + quote + "Patient" + quote + " " + quote + "P" + quote +
                     " INNER JOIN " + quote + "ClientZone" + quote + " " + quote + "PZ" + quote +
                     " ON " + quote + "PZ" + quote + "." + quote + "nClientZoneId" + quote + " = " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote +
                     " WHERE " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " = " + id;

            var values = ExecutionContext(connection =>
            {
                var returnVale = connection.Query<PatientModel,
                                                  BaseClassifierModel,
                                                  PatientModel>(sql, (client, zone) =>
                                                  {
                                                      client.Zone = zone;
                                                      return client;
                                                  }, commandType: CommandType.Text, splitOn: "Id").SingleOrDefault();
                return returnVale;
            });

            return values;
        }


        public PatientModel GetCiValidate(string ci)
        {
            const string quote = "\"";

            var sql = @"SELECT " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " " + quote + "Id" + quote +
                      " FROM " + quote + "Patient" + quote + " " + quote + "P" + quote +
                      " WHERE " + quote + "P" + quote + "." + quote + "sCi" + quote + " = @Ci";

            var values = ExecutionContext(connection =>
            {
                var returnValue = connection.Query<PatientModel>(sql, new { Ci = ci }).LastOrDefault();
                return returnValue;
            });

            return values;
        }

        public GetListClinicalHistoryByPatientIdModel GetListClinicalHistoryByPatientId(int id, int? doctorId, int limit, int page)
        {
            if (limit <= 0) limit = 20;
            if (page < 0) page = 0;

            var offset = page * limit;

            const string quote = "\"";

            var countSql =
                "SELECT COUNT(1) " +
                "FROM " + quote + "ClinicalHistory" + quote + " " + quote + "CH" + quote +
                " WHERE " + quote + "CH" + quote + "." + quote + "nPatientId" + quote + " = @PatientId" +
                " AND (" +
                quote + "CH" + quote + "." + quote + "nDoctorId" + quote + " = @DoctorId " +
                " OR @DoctorId IS NULL" +
                ")";

            var sql = @"SELECT  " + quote + "CH" + quote + "." + quote + "nClinicalHistoryId" + quote + " " + quote + "Id" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "nPatientId" + quote + " " + quote + "PatientId" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "dDateQuery" + quote + " " + quote + "DateQuery" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "sMotive" + quote + " " + quote + "Motive" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "sDiagnostic" + quote + " " + quote + "Diagnostic" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "sObservations" + quote + " " + quote + "Observations" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "tTotalCost" + quote + " " + quote + "TotalCost" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "bWasPaid" + quote + " " + quote + "WasPaid" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "nStatusId" + quote + " " + quote + "StatusId" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "bIsActive" + quote + " " + quote + "IsActive" + quote +

                             // -------- PATIENT --------
                             ", " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " " + quote + "Id" + quote +
                             ", " + quote + "P" + quote + "." + quote + "sFirstName" + quote + " " + quote + "FirstName" + quote +
                             ", " + quote + "P" + quote + "." + quote + "sLastName" + quote + " " + quote + "LastName" + quote +                             
                             ", " + quote + "P" + quote + "." + quote + "sPhone" + quote + " " + quote + "Phone" + quote +

                             // -------- DOCTOR --------
                             ", " + quote + "D" + quote + "." + quote + "nDoctorId" + quote + " " + quote + "Id" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sFirstName" + quote + " " + quote + "FirstName" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sLastName" + quote + " " + quote + "LastName" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sCi" + quote + " " + quote + "Ci" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sNit" + quote + " " + quote + "Nit" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sUbication" + quote + " " + quote + "Ubication" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sSpecialty" + quote + " " + quote + "Specialty" + quote +

                      " FROM " + quote + "ClinicalHistory" + quote + " " + quote + "CH" + quote +
                " INNER JOIN " + quote + "Patient" + quote + " " + quote + "P" + quote +
                       " ON " + quote + "CH" + quote + "." + quote + "nPatientId" + quote +
                       " = " + quote + "P" + quote + "." + quote + "nPatientId" + quote +
                " LEFT JOIN " + quote + "Doctor" + quote + " " + quote + "D" + quote +
                       " ON " + quote + "D" + quote + "." + quote + "nDoctorId" + quote +
                       " = " + quote + "CH" + quote + "." + quote + "nDoctorId" + quote +
                     " WHERE " + quote + "CH" + quote + "." + quote + "nPatientId" + quote + " = @PatientId" +
                       " AND (" +
                       quote + "CH" + quote + "." + quote + "nDoctorId" + quote + " = @DoctorId " +
                       " OR @DoctorId IS NULL" +
                       ")" +
                " ORDER BY " + quote + "CH" + quote + "." + quote + "nClinicalHistoryId" + quote + " DESC" +
                " LIMIT @Limit OFFSET @Offset";

            var result = ExecutionContext(connection =>
            {
                var total = connection.ExecuteScalar<int>(
                    countSql,
                    new { PatientId = id, DoctorId = doctorId });

                var list = connection.Query<ClinicalHistoryModel,
                                            PatientModel,
                                            DoctorModel,
                                            ClinicalHistoryModel>(
                    sql,
                    (clinicalHistory, patient, doctor) =>
                    {
                        clinicalHistory.Patient = patient;
                        clinicalHistory.Doctor = doctor;
                        return clinicalHistory;
                    },
                    new
                    {
                        PatientId = id,
                        DoctorId = doctorId,
                        Limit = limit,
                        Offset = offset
                    },
                    splitOn: "Id").ToList();

                return new GetListClinicalHistoryByPatientIdModel
                {
                    Limit = limit,
                    Page = page,
                    Total = total,
                    ClinicalHistorys = list
                };
            });

            return result;
        }

        public PatientModel GetPatientByAuthUserId(int id)
        {
            const string quote = "\"";
            var sql = @"SELECT  " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sFirstName" + quote + " " + quote + "FirstName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLastName" + quote + " " + quote + "LastName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sPhone" + quote + " " + quote + "Phone" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCi" + quote + " " + quote + "Ci" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sNit" + quote + " " + quote + "Nit" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sUbication" + quote + " " + quote + "Ubication" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote + " " + quote + "PatientZoneId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bHasPhoto" + quote + " " + quote + "HasPhoto" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCompany" + quote + " " + quote + "Company" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLatitude" + quote + " " + quote + "Latitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLongitude" + quote + " " + quote + "Longitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sReference" + quote + " " + quote + "Reference" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLink" + quote + " " + quote + "Link" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCodeVerified" + quote + " " + quote + "CodeVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsVerified" + quote + " " + quote + "IsVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nDepartamentId" + quote + " " + quote + "DepartamentId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nCityId" + quote + " " + quote + "CityId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nGenderId" + quote + " " + quote + "GenderId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nUsercode" + quote + " " + quote + "Usercode" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCreate" + quote + " " + quote + "Create" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCompDate" + quote + " " + quote + "CompDate" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsActive" + quote + " " + quote + "IsActive" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "nClientZoneId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "sDescription" + quote + " " + quote + "Name" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "sDescription" + quote + " " + quote + "Description" + quote +
                         ", " + quote + "PZ" + quote + "." + quote + "bStatus" + quote + " " + quote + "IsActive" + quote +
                     " FROM " + quote + "Patient" + quote + " " + quote + "P" + quote +
                     " INNER JOIN " + quote + "ClientZone" + quote + " " + quote + "PZ" + quote +
                     " ON " + quote + "PZ" + quote + "." + quote + "nClientZoneId" + quote + " = " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote +
                     " WHERE " + quote + "P" + quote + "." + quote + "nAuthUserId" + quote + " = @AuthUserId";

            var values = ExecutionContext(connection =>
            {
                var returnVale = connection.Query<PatientModel,
                                                  BaseClassifierModel,
                                                  PatientModel>(
                    sql,
                    (client, zone) =>
                    {
                        client.Zone = zone;
                        return client;
                    },
                    new { AuthUserId = id }, // 🔥 AQUÍ está la corrección
                    commandType: CommandType.Text,
                    splitOn: "Id"
                ).SingleOrDefault();

                return returnVale;
            });

            return values;
        }

        public DoctorModel GetDoctorByAuthUserId(int id)
        {
            const string quote = "\"";
            var sql = @"SELECT " + quote + "D" + quote + "." + quote + "nDoctorId" + quote + " " + quote + "Id" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sFirstName" + quote + " " + quote + "FirstName" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sLastName" + quote + " " + quote + "LastName" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sPhone" + quote + " " + quote + "Phone" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sCi" + quote + " " + quote + "Ci" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sNit" + quote + " " + quote + "Nit" + quote +
                      ", NULL " + quote + "PhotoByte" + quote +
                      ", NULL " + quote + "Photo" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sSpecialty" + quote + " " + quote + "Specialty" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sUbication" + quote + " " + quote + "Ubication" + quote +
                      ", COALESCE(" + quote + "D" + quote + "." + quote + "nLatitude" + quote + ", 0) " + quote + "Latitude" + quote +
                      ", COALESCE(" + quote + "D" + quote + "." + quote + "nLongitude" + quote + ", 0) " + quote + "Longitude" + quote +
                      ", " + quote + "D" + quote + "." + quote + "sLink" + quote + " " + quote + "Link" + quote +
                      ", " + quote + "D" + quote + "." + quote + "bIsEmergency" + quote + " " + quote + "IsEmergency" + quote +
                      ", " + quote + "D" + quote + "." + quote + "bIsActive" + quote + " " + quote + "IsActive" + quote +
                  " FROM " + quote + "Doctor" + quote + " " + quote + "D" + quote +
                  " WHERE " + quote + "D" + quote + "." + quote + "nAuthUserId" + quote + " = @AuthUserId";

            var values = ExecutionContext(connection =>
            {
                var returnVale = connection.Query<DoctorModel>(
                    sql,
                    new { AuthUserId = id },
                    commandType: CommandType.Text
                ).SingleOrDefault();

                return returnVale;
            });

            return values;
        }

        public IEnumerable<PatientModel> GetListPatientByDoctorId(int doctorId, string search)
        {
            const string quote = "\"";
            var sql = @"SELECT  " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sFirstName" + quote + " " + quote + "FirstName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLastName" + quote + " " + quote + "LastName" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sPhone" + quote + " " + quote + "Phone" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCi" + quote + " " + quote + "Ci" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sNit" + quote + " " + quote + "Nit" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sUbication" + quote + " " + quote + "Ubication" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCompany" + quote + " " + quote + "Company" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote + " " + quote + "PatientZoneId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bHasPhoto" + quote + " " + quote + "HasPhoto" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLatitude" + quote + " " + quote + "Latitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nLongitude" + quote + " " + quote + "Longitude" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sReference" + quote + " " + quote + "Reference" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sLink" + quote + " " + quote + "Link" + quote +
                         ", " + quote + "P" + quote + "." + quote + "sCodeVerified" + quote + " " + quote + "CodeVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsVerified" + quote + " " + quote + "IsVerified" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nDepartamentId" + quote + " " + quote + "DepartamentId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nCityId" + quote + " " + quote + "CityId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nGenderId" + quote + " " + quote + "GenderId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nDoctorId" + quote + " " + quote + "DoctorId" + quote +
                         ", " + quote + "P" + quote + "." + quote + "bIsActive" + quote + " " + quote + "IsActive" + quote +
                         ", " + quote + "P" + quote + "." + quote + "nUsercode" + quote + " " + quote + "Usercode" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCreate" + quote + " " + quote + "Create" + quote +
                         ", " + quote + "P" + quote + "." + quote + "dCompDate" + quote + " " + quote + "CompDate" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "nClientZoneId" + quote + " " + quote + "Id" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "sDescription" + quote + " " + quote + "Name" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "sDescription" + quote + " " + quote + "Description" + quote +
                         ", " + quote + "Z" + quote + "." + quote + "bStatus" + quote + " " + quote + "IsActive" + quote +
                     " FROM " + quote + "Patient" + quote + " " + quote + "P" + quote +
                " LEFT JOIN " + quote + "ClientZone" + quote + " " + quote + "Z" + quote +
                     " ON " + quote + "Z" + quote + "." + quote + "nClientZoneId" + quote + " = " + quote + "P" + quote + "." + quote + "nPatientZoneId" + quote +
                " WHERE ( " +
                        "   " + quote + "P" + quote + "." + quote + "nDoctorId" + quote + " = @DoctorId " +
                        "   OR EXISTS ( " +
                        "       SELECT 1 FROM " + quote + "ClinicalHistory" + quote + " CH " +
                        "       WHERE CH." + quote + "nPatientId" + quote + " = " + quote + "P" + quote + "." + quote + "nPatientId" + quote +
                        "         AND CH." + quote + "nDoctorId" + quote + " = @DoctorId " +
                        "         AND CH." + quote + "nStatusId" + quote + " IN (1, 2) " +
                        "   ) " +
                        " ) " +
                " AND ( @Search IS NULL OR @Search = '' OR " +
                        "LOWER(COALESCE(" + quote + "P" + quote + "." + quote + "sFirstName" + quote + ", '')) LIKE '%' || LOWER(@Search) || '%' " +
                        "OR LOWER(COALESCE(" + quote + "P" + quote + "." + quote + "sLastName" + quote + ", '')) LIKE '%' || LOWER(@Search) || '%' " +
                        "OR LOWER(COALESCE(" + quote + "P" + quote + "." + quote + "sFirstName" + quote + ", '') || ' ' || COALESCE(" + quote + "P" + quote + "." + quote + "sLastName" + quote + ", '')) LIKE '%' || LOWER(@Search) || '%' " +
                    " ) " +
                " ORDER BY " + quote + "P" + quote + "." + quote + "sFirstName" + quote + " ASC, " + quote + "P" + quote + "." + quote + "sLastName" + quote + " ASC ";

            var values = ExecutionContext(connection =>
            {
                var returnVale = connection.Query<PatientModel,
                                                  BaseClassifierModel,
                                                  PatientModel>(
                    sql,
                    (client, zone) =>
                    {
                        client.Zone = zone;
                        return client;
                    },
                    param: new { DoctorId = doctorId, Search = search },
                    commandType: CommandType.Text,
                    splitOn: "Id"
                ).ToList();

                return returnVale;
            });

            return values;
        }

        public ClinicalHistoryModel GetClinicalHistoryById(int id)
        {
            const string quote = "\"";

            var sql = @"SELECT  " + quote + "CH" + quote + "." + quote + "nClinicalHistoryId" + quote + " AS " + quote + "Id" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "nPatientId" + quote + " AS " + quote + "PatientId" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "dDateQuery" + quote + " AS " + quote + "DateQuery" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "sMotive" + quote + " AS " + quote + "Motive" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "sDiagnostic" + quote + " AS " + quote + "Diagnostic" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "sObservations" + quote + " AS " + quote + "Observations" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "tTotalCost" + quote + " AS " + quote + "TotalCost" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "bWasPaid" + quote + " AS " + quote + "WasPaid" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "nStatusId" + quote + " AS " + quote + "StatusId" + quote +
                             ", " + quote + "CH" + quote + "." + quote + "bIsActive" + quote + " AS " + quote + "IsActive" + quote +

                             // -------- PATIENT --------
                             ", " + quote + "P" + quote + "." + quote + "nPatientId" + quote + " AS " + quote + "Id" + quote +
                             ", " + quote + "P" + quote + "." + quote + "sFirstName" + quote + " AS " + quote + "FirstName" + quote +
                             ", " + quote + "P" + quote + "." + quote + "sLastName" + quote + " AS " + quote + "LastName" + quote +
                             ", " + quote + "P" + quote + "." + quote + "sPhone" + quote + " AS " + quote + "Phone" + quote +

                             // -------- DOCTOR --------
                             ", " + quote + "D" + quote + "." + quote + "nDoctorId" + quote + " AS " + quote + "Id" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sFirstName" + quote + " AS " + quote + "FirstName" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sLastName" + quote + " AS " + quote + "LastName" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sCi" + quote + " AS " + quote + "Ci" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sNit" + quote + " AS " + quote + "Nit" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sUbication" + quote + " AS " + quote + "Ubication" + quote +
                             ", " + quote + "D" + quote + "." + quote + "sSpecialty" + quote + " AS " + quote + "Specialty" + quote +

                      " FROM " + quote + "ClinicalHistory" + quote + " " + quote + "CH" + quote +
                " INNER JOIN " + quote + "Patient" + quote + " " + quote + "P" + quote +
                       " ON " + quote + "CH" + quote + "." + quote + "nPatientId" + quote +
                       " = " + quote + "P" + quote + "." + quote + "nPatientId" + quote +
                " LEFT JOIN " + quote + "Doctor" + quote + " " + quote + "D" + quote +
                       " ON " + quote + "D" + quote + "." + quote + "nDoctorId" + quote +
                       " = " + quote + "CH" + quote + "." + quote + "nDoctorId" + quote +
                     " WHERE " + quote + "CH" + quote + "." + quote + "nClinicalHistoryId" + quote + " = @Id";

            var result = ExecutionContext(connection =>
            {
                var record = connection.Query<ClinicalHistoryModel,
                                              PatientModel,
                                              DoctorModel,
                                              ClinicalHistoryModel>(
                    sql,
                    (clinicalHistory, patient, doctor) =>
                    {
                        clinicalHistory.Patient = patient;
                        clinicalHistory.Doctor = doctor;
                        return clinicalHistory;
                    },
                    new { Id = id },
                    splitOn: "Id"
                ).FirstOrDefault();

                return record;
            });

            return result;
        }
    }
}