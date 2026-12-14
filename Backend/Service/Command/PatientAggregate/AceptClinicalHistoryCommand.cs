using MediatR;

namespace Service.Command.PatientAggregate
{
    public class AceptClinicalHistoryCommand : IRequest<Unit>
    {
        internal int Id { get; private set; }
        /// <summary>Recordar al paciente 1 hora antes. Si no se envía, queda activado.</summary>
        public bool AutoReminder { get; set; } = true;
        public void setId(int id) 
        {
            Id = id;
        }
    }
}
