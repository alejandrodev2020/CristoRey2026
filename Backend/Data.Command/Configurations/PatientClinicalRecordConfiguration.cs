using Domain.Entities.DoctorAggregate;
using Domain.Entities.PatientAggregate;
using Domain.Entities.PatientClinicalRecordAggregate;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Data.Command.Configurations
{
    public class PatientClinicalRecordConfiguration : IEntityTypeConfiguration<PatientClinicalRecord>
    {
        public void Configure(EntityTypeBuilder<PatientClinicalRecord> builder)
        {
            builder.ToTable("PatientClinicalRecord");
            builder.HasKey(r => r.Id);
            builder.HasIndex(r => new { r.PatientId, r.DoctorId }).IsUnique();
            builder.HasOne<Patient>().WithMany().HasForeignKey(r => r.PatientId).OnDelete(DeleteBehavior.Restrict);
            builder.HasOne<Doctor>().WithMany().HasForeignKey(r => r.DoctorId).OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class PatientClinicalRecordFileConfiguration : IEntityTypeConfiguration<PatientClinicalRecordFile>
    {
        public void Configure(EntityTypeBuilder<PatientClinicalRecordFile> builder)
        {
            builder.ToTable("PatientClinicalRecordFile", t => t.HasCheckConstraint("CK_PatientClinicalRecordFile_Storage",
                "\"nSize\" > 0 AND ((\"sData\" IS NOT NULL AND octet_length(\"sData\") = \"nSize\" AND \"sCloudinaryPublicId\" IS NULL AND \"sUrl\" IS NULL) OR (\"sData\" IS NULL AND length(\"sCloudinaryPublicId\") > 0 AND length(\"sUrl\") > 0 AND \"sCloudinaryPublicId\" IS NOT NULL AND \"sUrl\" IS NOT NULL))"));
            builder.HasKey(f => f.Id);
            builder.Property(f => f.FileName).HasMaxLength(255).IsRequired();
            builder.Property(f => f.ContentType).HasMaxLength(150).IsRequired();
            builder.Property(f => f.CloudinaryPublicId).HasMaxLength(500);
            builder.Property(f => f.Url).HasMaxLength(1000);
            builder.HasOne<PatientClinicalRecord>().WithMany().HasForeignKey(f => f.PatientClinicalRecordId).OnDelete(DeleteBehavior.Restrict);
            builder.HasOne<ClinicalHistory>().WithMany().HasForeignKey(f => f.ClinicalHistoryId).OnDelete(DeleteBehavior.Restrict);
        }
    }
}
