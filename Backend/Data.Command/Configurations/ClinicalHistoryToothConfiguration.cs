using Domain.Entities.PatientAggregate;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Data.Command.Configurations
{
    public class ClinicalHistoryToothConfiguration : IEntityTypeConfiguration<ClinicalHistoryTooth>
    {
        public void Configure(EntityTypeBuilder<ClinicalHistoryTooth> builder)
        {
            builder.ToTable("ClinicalHistoryTooth");

            builder.HasKey(t => t.Id);
            builder.Property(t => t.Id).HasColumnName("nClinicalHistoryToothId").IsRequired();

            builder.Property(t => t.ClinicalHistoryId).HasColumnName("nClinicalHistoryId").IsRequired();
            builder.Property(t => t.ToothCode).HasColumnName("nToothCode").IsRequired();
            builder.Property(t => t.ConditionId).HasColumnName("nConditionId").IsRequired();

            // Opcionales
            builder.Property(t => t.Procedure).HasColumnName("sProcedure").HasMaxLength(150).IsRequired(false);
            builder.Property(t => t.Surface).HasColumnName("sSurface").HasMaxLength(30).IsRequired(false);
            builder.Property(t => t.Notes).HasColumnName("sNotes").HasMaxLength(500).IsRequired(false);

            builder.HasOne<ClinicalHistory>()
                   .WithMany()
                   .HasForeignKey(t => t.ClinicalHistoryId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasIndex(t => t.ClinicalHistoryId);
        }
    }
}
