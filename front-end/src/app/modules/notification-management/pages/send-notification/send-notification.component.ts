import { Component, OnInit } from '@angular/core';
import Swal from 'sweetalert2';
import { NotificationManagementService } from '../../services/notification-management.service';

@Component({
  selector: 'app-send-notification',
  templateUrl: './send-notification.component.html',
})
export class SendNotificationComponent implements OnInit {
  title = '';
  message = '';
  group: 'PATIENTS' | 'DOCTORS' = 'PATIENTS';
  audience: 'PATIENTS' | 'DOCTORS' | 'USERS' = 'PATIENTS';
  users: any[] = [];
  selected = new Set<number>();
  search = '';
  sending = false;

  groups = [
    { value: 'PATIENTS', emoji: '🧑', label: 'Pacientes', singular: 'paciente', plural: 'pacientes' },
    { value: 'DOCTORS', emoji: '🩺', label: 'Doctores', singular: 'doctor', plural: 'doctores' },
  ];

  get groupInfo() { return this.groups.find((g) => g.value === this.group)!; }

  get audiences() {
    return [
      { value: this.group, emoji: '👥', label: 'Todos los ' + this.groupInfo.plural, help: 'Llegará a todos los que tengan la app' },
      { value: 'USERS', emoji: '🎯', label: this.groupInfo.label + ' seleccionados', help: 'Elige a quién enviarlo de la lista' },
    ];
  }

  setGroup(g: 'PATIENTS' | 'DOCTORS'): void {
    if (this.group === g) { return; }
    this.group = g;
    this.audience = g;
    this.selected.clear();
    this.search = '';
    this.users = [];
    this.loadUsers();
  }

  templates = [
    { emoji: '🕒', name: 'Horario de atención', title: 'Horario de atención', message: 'Te recordamos que atendemos de lunes a viernes de 9:00 a 19:00. ¡Agenda tu cita desde la app!' },
    { emoji: '🎉', name: 'Promoción', title: '¡Promoción especial!', message: 'Este mes tienes descuento en limpieza dental. Agenda tu cita desde la app y aprovecha.' },
    { emoji: '🔔', name: 'Recordatorio de cita', title: 'Recuerda tu cita', message: 'No olvides tu próxima cita en Clínica Dental Cristo Rey. Revisa los detalles en la pestaña Citas.' },
    { emoji: '📅', name: 'Recordatorio doctores', title: 'Recordatorio de agenda', message: 'Revisa tus citas de hoy y confirma tu disponibilidad en la app Mi Dentista.' },
    { emoji: '🪥', name: 'Consejo de salud', title: 'Consejo dental', message: 'Cepíllate los dientes después de cada comida y usa hilo dental todos los días.' },
    { emoji: '⚠️', name: 'Aviso importante', title: 'Aviso importante', message: 'Por motivos de fuerza mayor la clínica permanecerá cerrada hoy. Disculpa las molestias.' },
  ];

  now = '';
  today = '';

  constructor(private service: NotificationManagementService) {}

  ngOnInit(): void {
    this.loadUsers();
    const d = new Date();
    this.now = d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false });
    this.today = d.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  applyTemplate(t: { title: string; message: string }): void {
    this.title = t.title;
    this.message = t.message;
  }

  initials(name: string): string {
    return (name ?? '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  loadUsers(): void {
    this.service.getUsers(this.group).subscribe((resp) => (this.users = resp ?? []));
  }

  get filteredUsers(): any[] {
    const q = this.search.trim().toLowerCase();
    return q ? this.users.filter((u) => (u.fullName ?? '').toLowerCase().includes(q)) : this.users;
  }

  get recipients(): number {
    return this.audience === 'USERS' ? this.selected.size : this.users.length;
  }

  get allFilteredSelected(): boolean {
    return this.filteredUsers.length > 0 && this.filteredUsers.every((u) => this.selected.has(u.userId));
  }

  toggleAll(): void {
    const all = this.allFilteredSelected;
    this.filteredUsers.forEach((u) => (all ? this.selected.delete(u.userId) : this.selected.add(u.userId)));
  }

  get withoutDevice(): number {
    const list = this.audience === 'USERS' ? this.users.filter((u) => this.selected.has(u.userId)) : this.users;
    return list.filter((u) => u.devices === 0).length;
  }

  roleLabel(roleId: number): string {
    return roleId === 1 ? 'Administrador' : roleId === 2 ? 'Doctor' : roleId === 3 ? 'Paciente' : '';
  }

  toggle(id: number): void {
    this.selected.has(id) ? this.selected.delete(id) : this.selected.add(id);
  }

  get canSend(): boolean {
    return !this.sending && this.title.trim().length > 0 && this.message.trim().length > 0 && this.recipients > 0;
  }

  send(): void {
    if (!this.canSend) { return; }
    this.sending = true;
    this.service.send({
      title: this.title,
      message: this.message,
      audience: this.audience,
      userIds: this.audience === 'USERS' ? Array.from(this.selected) : undefined,
    }).subscribe({
      next: (r) => {
        this.sending = false;
        Swal.fire({
          icon: r.failed > 0 ? 'warning' : 'success',
          title: 'Notificación enviada',
          text: `Usuarios: ${r.users} · Dispositivos: ${r.devices} · Enviadas: ${r.sent} · Fallidas: ${r.failed}`,
        });
        this.title = '';
        this.message = '';
        this.selected.clear();
      },
      error: (e) => {
        this.sending = false;
        Swal.fire({ icon: 'error', title: 'Ocurrió un problema...', text: e?.error?.message ?? 'No se pudo enviar la notificación' });
      },
    });
  }
}
