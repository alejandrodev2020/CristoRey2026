using Data.Query.Repository;
using Microsoft.Extensions.DependencyInjection;
using Service.Query.AuthUserQuery;
using Service.Query.DoctorQuery;
using Service.Query.NotificationQuery;
using Service.Query.OptionsQuery;
using Service.Query.PatientQuery;
using Service.Query.ToothQuery;

namespace Data.Query
{
    public static class Service
    {
        public static void RegisterDataQuery(this IServiceCollection services, string connectionString)
        {
            services.AddScoped<IAuthUserQueryRepository>(x => new AuthUserQueryRepository(connectionString));
            services.AddScoped<IDoctorQueryRepository>(x => new DoctorQueryRepository(connectionString));
            services.AddScoped<IOptionsQueryRepository>(x => new OptionsQueryRepository(connectionString));
            services.AddScoped<IPatientQueryRepository>(x => new PatientQueryRepository(connectionString));
            services.AddScoped<INotificationQueryRepository>(x => new NotificationQueryRepository(connectionString));
            services.AddScoped<IClinicalHistoryToothQueryRepository>(x => new ClinicalHistoryToothQueryRepository(connectionString));
            services.AddScoped<global::Service.Query.PatientClinicalRecordQuery.IPatientClinicalRecordQueryRepository>(x => new PatientClinicalRecordQueryRepository(connectionString));

        }
    }
}
