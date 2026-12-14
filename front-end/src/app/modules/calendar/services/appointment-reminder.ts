import Swal from 'sweetalert2';
import { CalendarService } from './calendar.service';

/** Se puede recordar una cita que no esté cancelada y que todavía no haya pasado. */
export function canRemind(appointment: any): boolean {
  return !!appointment && appointment.statusId !== 3 && new Date(appointment.dateQuery) > new Date();
}

/** Pide confirmación (envía mensajes reales al paciente) y envía el recordatorio. */
export function confirmAndSendReminder(service: CalendarService, appointment: any): void {
  const name = `${appointment.patient?.firstName ?? ''} ${appointment.patient?.lastName ?? ''}`.trim() || 'el paciente';

  Swal.fire({
    title: '¿Enviar recordatorio?',
    text: `Se enviará un aviso de la cita a ${name}.`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Enviar',
    cancelButtonText: 'Volver'
  }).then((result) => {
    if (!result.isConfirmed) return;
    service.sendReminder(appointment.id).subscribe({
      next: () => Swal.fire('Recordatorio enviado', '', 'success'),
      error: (error) => Swal.fire('No se pudo enviar', error?.error?.message ?? 'Inténtalo nuevamente.', 'error')
    });
  });
}
