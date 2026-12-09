using Dapper;
using Resources.Data.Query.Repository;
using Service.Models.Notification;
using Service.Query.NotificationQuery;
using System.Data;

namespace Data.Query.Repository
{
    public class NotificationQueryRepository : BaseQueryRepository, INotificationQueryRepository
    {
        public NotificationQueryRepository(string connectionString)
            : base(connectionString)
        {
        }

        public IEnumerable<NotificationModel> GetMyNotificationsByTargetUserId(
            int targetUserId,
            bool onlyUnread)
        {
            const string quote = "\"";

            var sql = @"SELECT 
                            " + quote + "nNotificationId" + quote + @" AS " + quote + "Id" + quote + @",
                            " + quote + "nTargetUserId" + quote + @" AS " + quote + "TargetUserId" + quote + @",
                            " + quote + "nSenderUserId" + quote + @" AS " + quote + "SenderUserId" + quote + @",
                            " + quote + "sTitle" + quote + @" AS " + quote + "Title" + quote + @",
                            " + quote + "sMessage" + quote + @" AS " + quote + "Message" + quote + @",
                            " + quote + "sType" + quote + @" AS " + quote + "Type" + quote + @",
                            " + quote + "sActionUrl" + quote + @" AS " + quote + "ActionUrl" + quote + @",
                            " + quote + "bIsRead" + quote + @" AS " + quote + "IsRead" + quote + @",
                            " + quote + "dCreatedAt" + quote + @" AS " + quote + "CreatedAt" + quote + @",
                            " + quote + "dReadAt" + quote + @" AS " + quote + "ReadAt" + quote + @"
                        FROM " + quote + "Notification" + quote + @"
                        WHERE " + quote + "nTargetUserId" + quote + @" = @TargetUserId
                          AND (
                                @OnlyUnread = FALSE
                                OR " + quote + "bIsRead" + quote + @" = FALSE
                              )
                          AND " + quote + "bStatus" + quote + @" = TRUE
                        ORDER BY " + quote + "dCreatedAt" + quote + @" DESC";

            var values = ExecutionContext(connection =>
            {
                var returnValue = connection.Query<NotificationModel>(
                    sql,
                    new
                    {
                        TargetUserId = targetUserId,
                        OnlyUnread = onlyUnread
                    },
                    commandType: CommandType.Text
                ).ToList();

                return returnValue;
            });

            return values;
        }

        public NotificationModel GetNotificationById(int notificationId)
        {
            const string quote = "\"";

            var sql = @"SELECT 
                            " + quote + "nNotificationId" + quote + @" AS " + quote + "Id" + quote + @",
                            " + quote + "nTargetUserId" + quote + @" AS " + quote + "TargetUserId" + quote + @",
                            " + quote + "nSenderUserId" + quote + @" AS " + quote + "SenderUserId" + quote + @",
                            " + quote + "sTitle" + quote + @" AS " + quote + "Title" + quote + @",
                            " + quote + "sMessage" + quote + @" AS " + quote + "Message" + quote + @",
                            " + quote + "sType" + quote + @" AS " + quote + "Type" + quote + @",
                            " + quote + "sActionUrl" + quote + @" AS " + quote + "ActionUrl" + quote + @",
                            " + quote + "bIsRead" + quote + @" AS " + quote + "IsRead" + quote + @",
                            " + quote + "dCreatedAt" + quote + @" AS " + quote + "CreatedAt" + quote + @",
                            " + quote + "dReadAt" + quote + @" AS " + quote + "ReadAt" + quote + @"
                        FROM " + quote + "Notification" + quote + @"
                        WHERE " + quote + "nNotificationId" + quote + @" = @NotificationId";

            var value = ExecutionContext(connection =>
            {
                var result = connection.QueryFirstOrDefault<NotificationModel>(
                    sql,
                    new { NotificationId = notificationId },
                    commandType: CommandType.Text
                );

                return result;
            });

            return value;
        }

        public int GetUnreadNotificationsCount(int targetUserId)
        {
            const string quote = "\"";

            var sql = @"SELECT COUNT(*)
                        FROM " + quote + "Notification" + quote + @"
                        WHERE " + quote + "nTargetUserId" + quote + @" = @TargetUserId
                          AND " + quote + "bIsRead" + quote + @" = FALSE
                          AND " + quote + "bStatus" + quote + @" = TRUE";

            var value = ExecutionContext(connection =>
            {
                return connection.ExecuteScalar<int>(
                    sql,
                    new { TargetUserId = targetUserId },
                    commandType: CommandType.Text
                );
            });

            return value;
        }

        public IEnumerable<NotificationTargetModel> GetNotificationTargets(int[]? roleIds, int[]? userIds)
        {
            // Pacientes: se parte de Patient -> AuthUser (su usuario) -> AuthUserDevice (tokens),
            // sin depender del rol ni de los flags del AuthUser.
            bool byUsers = roleIds == null && userIds != null && userIds.Length > 0;
            if ((roleIds != null && roleIds.Length == 1 && roleIds[0] == 3) || byUsers)
            {
                var patientSql = @"SELECT u.""nAuthUserId"" AS ""UserId"",
                               TRIM(COALESCE(p.""sFirstName"", '') || ' ' || COALESCE(p.""sLastName"", '')) AS ""FullName"",
                               3 AS ""RoleId"",
                               d.""sDeviceToken"" AS ""Token""
                        FROM ""Patient"" p
                        INNER JOIN ""AuthUser"" u ON u.""nAuthUserId"" = p.""nAuthUserId""
                        LEFT JOIN ""AuthUserDevice"" d
                               ON d.""nAuthUserId"" = u.""nAuthUserId""
                              AND COALESCE(d.""bIsActive"", TRUE) = TRUE
                        WHERE (cardinality(@UserIds) = 0 OR u.""nAuthUserId"" = ANY(@UserIds))
                        ORDER BY ""FullName""";

                var patients = ExecutionContext(connection =>
                    connection.Query<NotificationTargetModel>(
                        patientSql,
                        new { UserIds = userIds ?? Array.Empty<int>() },
                        commandType: CommandType.Text).ToList());
                if (!byUsers) return patients;

                // Seleccionados: pueden ser pacientes y/o doctores
                var doctorsSel = GetDoctorTargets(userIds);
                var all = patients.Concat(doctorsSel).ToList();
                if (all.Count > 0) return all;
            }

            if (roleIds != null && roleIds.Length == 1 && roleIds[0] == 2)
            {
                return GetDoctorTargets(null);
            }

            var sql = @"SELECT u.""nAuthUserId"" AS ""UserId"",
                               TRIM(COALESCE(u.""sFirstName"", '') || ' ' || COALESCE(u.""sLastName"", '')) AS ""FullName"",
                               u.""nAuthRoleId"" AS ""RoleId"",
                               d.""sDeviceToken"" AS ""Token""
                        FROM ""AuthUser"" u
                        LEFT JOIN ""AuthUserDevice"" d
                               ON d.""nAuthUserId"" = u.""nAuthUserId""
                              AND d.""bIsActive"" = TRUE
                        WHERE COALESCE(u.""bStatus"", TRUE) = TRUE
                          AND COALESCE(u.""bIsActive"", TRUE) = TRUE
                          AND (cardinality(@RoleIds) = 0
                               OR u.""nAuthRoleId"" = ANY(@RoleIds)
                               OR (3 = ANY(@RoleIds) AND EXISTS (SELECT 1 FROM ""Patient"" p WHERE p.""nAuthUserId"" = u.""nAuthUserId""))
                               OR (2 = ANY(@RoleIds) AND EXISTS (SELECT 1 FROM ""Doctor"" dr WHERE dr.""nAuthUserId"" = u.""nAuthUserId"")))
                          AND (cardinality(@UserIds) = 0 OR u.""nAuthUserId"" = ANY(@UserIds))
                        ORDER BY ""FullName""";

            return ExecutionContext(connection =>
                connection.Query<NotificationTargetModel>(
                    sql,
                    new { RoleIds = roleIds ?? Array.Empty<int>(), UserIds = userIds ?? Array.Empty<int>() },
                    commandType: CommandType.Text).ToList());
        }

        private List<NotificationTargetModel> GetDoctorTargets(int[]? userIds)
        {
            var doctorSql = @"SELECT u.""nAuthUserId"" AS ""UserId"",
                               TRIM(COALESCE(dr.""sFirstName"", '') || ' ' || COALESCE(dr.""sLastName"", '')) AS ""FullName"",
                               2 AS ""RoleId"",
                               d.""sDeviceToken"" AS ""Token""
                        FROM ""Doctor"" dr
                        INNER JOIN ""AuthUser"" u ON u.""nAuthUserId"" = dr.""nAuthUserId""
                        LEFT JOIN ""AuthUserDevice"" d
                               ON d.""nAuthUserId"" = u.""nAuthUserId""
                              AND COALESCE(d.""bIsActive"", TRUE) = TRUE
                        WHERE (cardinality(@UserIds) = 0 OR u.""nAuthUserId"" = ANY(@UserIds))
                        ORDER BY ""FullName""";

            return ExecutionContext(connection =>
                connection.Query<NotificationTargetModel>(
                    doctorSql,
                    new { UserIds = userIds ?? Array.Empty<int>() },
                    commandType: CommandType.Text).ToList());
        }
    }
}
