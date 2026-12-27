using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Service.Notifications;
using System.Reflection;

namespace Service
{
    public static class Service
    {
        public static void AddApplicationLayer(this IServiceCollection services)
        {
            services.AddMediatR(Assembly.GetExecutingAssembly(), Assembly.Load("Service"));

            services.AddScoped<FirebaseNotificationService>();
            services.AddScoped<AppointmentReminderSender>();
            services.AddScoped<Common.ClinicalRecords.IClinicalRecordDoctor, Common.ClinicalRecords.ClinicalRecordDoctor>();
            services.AddSingleton<Common.ClinicalRecords.IClinicalRecordImageService, Common.ClinicalRecords.CloudinaryClinicalRecordImageService>();

            Processes.Reports.ReportPdfFonts.Configure();
            services.AddScoped<Processes.Reports.IClinicalRecordPhotoLoader, Processes.Reports.ClinicalRecordPhotoLoader>();
            services.AddSingleton<Processes.Reports.ClinicalRecordPdfRenderer>();
        }

    }
}
