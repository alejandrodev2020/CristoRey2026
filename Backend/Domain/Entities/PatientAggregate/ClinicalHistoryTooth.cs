using Resources.Domain.Entities;
using Resources.Domain.Entities.Repository;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Domain.Entities.PatientAggregate
{
    /// <summary>
    /// Diente tratado u observado en una cita. Es opcional: una cita sin dientes no tiene filas.
    /// </summary>
    public class ClinicalHistoryTooth : BaseModel, IAggregateRoot
    {
        /// <summary>Estados posibles de una pieza (1 sano, 2 caries, 3 tratado, 4 ausente/extraído).</summary>
        public const int MinCondition = 1;
        public const int MaxCondition = 4;

        internal ClinicalHistoryTooth()
        {
        }

        [Column("nClinicalHistoryToothId")]
        [Required]
        public override int Id { get; protected set; }

        /// <summary>Cita a la que pertenece</summary>
        [Column("nClinicalHistoryId")]
        [Required]
        public int ClinicalHistoryId { get; private set; }

        /// <summary>Número de pieza en notación FDI (11-48 permanentes, 51-85 temporales)</summary>
        [Column("nToothCode")]
        [Required]
        public int ToothCode { get; private set; }

        /// <summary>1 sano, 2 caries, 3 tratado, 4 ausente/extraído</summary>
        [Column("nConditionId")]
        [Required]
        public int ConditionId { get; private set; }

        /// <summary>Procedimiento realizado (texto libre, opcional)</summary>
        [Column("sProcedure")]
        public string? Procedure { get; private set; }

        /// <summary>Superficie del diente (ej: oclusal, mesial), opcional</summary>
        [Column("sSurface")]
        public string? Surface { get; private set; }

        /// <summary>Nota clínica, opcional</summary>
        [Column("sNotes")]
        public string? Notes { get; private set; }

        public static bool IsValidToothCode(int code)
        {
            var tens = code / 10;
            var units = code % 10;
            if (tens >= 1 && tens <= 4) return units >= 1 && units <= 8;   // permanentes
            if (tens >= 5 && tens <= 8) return units >= 1 && units <= 5;   // temporales
            return false;
        }

        public static ClinicalHistoryTooth Create(int clinicalHistoryId, int toothCode, int conditionId,
                                                  string? procedure, string? surface, string? notes)
        {
            var tooth = new ClinicalHistoryTooth { ClinicalHistoryId = clinicalHistoryId, Status = true };
            tooth.Update(toothCode, conditionId, procedure, surface, notes);
            return tooth;
        }

        public void Update(int toothCode, int conditionId, string? procedure, string? surface, string? notes)
        {
            if (!IsValidToothCode(toothCode))
                throw new ArgumentException($"Pieza dental no válida: {toothCode}.");
            if (conditionId < MinCondition || conditionId > MaxCondition)
                throw new ArgumentException($"Estado de pieza no válido: {conditionId}.");

            ToothCode = toothCode;
            ConditionId = conditionId;
            Procedure = Clean(procedure, 150);
            Surface = Clean(surface, 30);
            Notes = Clean(notes, 500);
        }

        private static string? Clean(string? value, int max)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            value = value.Trim();
            return value.Length > max ? value[..max] : value;
        }
    }

    public interface IClinicalHistoryToothRepository : IRepository<ClinicalHistoryTooth>
    {
        Task<List<ClinicalHistoryTooth>> FindByClinicalHistoryIdAsync(int clinicalHistoryId);
    }
}
