import { AfterViewInit, Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { CalendarService } from '../../services/calendar.service';
import { canRemind, confirmAndSendReminder } from '../../services/appointment-reminder';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-preview-confirmation',
  templateUrl: './preview-confirmation.component.html',
  styleUrls: ['./preview-confirmation.component.scss']
})
export class PreviewConfirmationComponent implements AfterViewInit {
  form: FormGroup;
  appointment: any; 
  patient: any;     
  doctor: any;
  autoReminder = true;
  busy = false;

  @ViewChild('aForm2') aForm2: ElementRef;

  constructor(
    private dialogRef: MatDialogRef<any>,
    @Inject(MAT_DIALOG_DATA) data: any,
    private service : CalendarService,
    private fb: FormBuilder
  ) {
    this.appointment = data?.data || data;
    this.patient = this.appointment?.patient;
    this.doctor = this.appointment?.doctor;

    // Form vacío por si deseas capturar algo después
    this.form = this.fb.group({
      note: [null],
    });
  }

  ngAfterViewInit() {}

  close(): void {
    this.dialogRef.close(null);
  }

  statusLabel(): string {
    switch (this.appointment?.statusId) {
      case 1: return 'Pendiente';
      case 2: return 'Aceptada';
      case 3: return 'Cancelada';
      default: return 'Desconocido';
    }
  }

  get isPending(): boolean {
    return this.appointment?.statusId === 1;
  }

  get canRemind(): boolean {
    return canRemind(this.appointment);
  }

  remind(): void {
    confirmAndSendReminder(this.service, this.appointment);
  }

  onAccept(): void {
    this.run(this.service.aceptCita(this.appointment.id, this.autoReminder), 'accept', 'La cita fue aceptada');
  }

  onReject(): void {
    Swal.fire({
      title: '¿Rechazar la cita?',
      text: 'Se le avisará al paciente.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Rechazar',
      cancelButtonText: 'Volver',
      confirmButtonColor: '#C62828'
    }).then((result) => {
      if (result.isConfirmed) {
        this.run(this.service.rejectCita(this.appointment.id), 'reject', 'La cita fue rechazada');
      }
    });
  }

  private run(request: Observable<any>, action: string, title: string): void {
    this.busy = true;
    request.subscribe({
      next: () => {
        Swal.fire({ position: 'top-end', icon: 'success', title, showConfirmButton: false, timer: 1500 });
        this.dialogRef.close({ action, appointment: this.appointment });
      },
      error: (error) => {
        this.busy = false;
        Swal.fire('No se pudo completar', error?.error?.message ?? 'Inténtalo nuevamente.', 'error');
      }
    });
  }

  control(key: string): FormControl {
    return this.form.controls[key] as FormControl;
  }
}
