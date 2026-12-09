import {BaseService} from '../../../shared/services/base.service';
import {ymd} from '../../appointments/services/AppointmentService';

/** statusId del backend: 1 pendiente, 2 aceptada, 3 cancelada. */
export interface IDoctorAppointment {
  id: number;
  patientId: number;
  dateQuery: string;
  motive?: string;
  statusId: number;
  patient?: {id: number; firstName: string; lastName: string; phone?: string};
}

export interface INotification {
  id: number;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
}

export const DOCTOR_ROLE_ID = 2;

class DoctorPanelService extends BaseService {
  /** Citas del doctor logueado entre dos fechas (inclusive). */
  async getAppointments(from: Date, to: Date, limit = 100): Promise<IDoctorAppointment[]> {
    const res = await this.get<{data?: {clinicalHistorys?: IDoctorAppointment[]}}>(
      `api/doctor/clinical-history?Limit=${limit}&Page=0&DateInit=${ymd(from)}&DateEnd=${ymd(to)}`,
    );
    return (res?.data?.clinicalHistorys ?? [])
      .filter(Boolean)
      .sort((a, b) => a.dateQuery.localeCompare(b.dateQuery));
  }

  accept(id: number) {
    return this.put(`api/doctor/clinical-history/${id}/acept`, {});
  }

  reject(id: number) {
    return this.put(`api/doctor/clinical-history/${id}/reject`, {});
  }

  /** Push + bandeja al paciente de la cita. Sin `message` el backend arma el texto con la fecha. */
  sendReminder(id: number, message?: string) {
    return this.post(`api/doctor/clinical-history/${id}/reminder`, {message: message?.trim() || null});
  }

  async getNotifications(): Promise<INotification[]> {
    const res = await this.get<{data?: INotification[]}>('api/notification/my-notifications');
    return res?.data ?? [];
  }

  async getUnreadCount(): Promise<number> {
    const res = await this.get<{data?: number}>('api/notification/unread-count');
    return Number(res?.data ?? 0);
  }

  setRead(notificationId: number, isRead = true) {
    return this.put('api/notification/change-read-status', {notificationId, isRead});
  }
}

export const doctorPanelService = new DoctorPanelService();

export const APPT_STATUS: Record<number, string> = {1: 'Pendiente', 2: 'Aceptada', 3: 'Cancelada'};

export const boTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-BO', {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/La_Paz'});

export const boDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-BO', {weekday: 'short', day: '2-digit', month: 'short', timeZone: 'America/La_Paz'});
