import {BaseService} from '../../../shared/services/base.service';
import {ymd} from '../../appointments/services/AppointmentService';

/** statusId del backend: 1 pendiente, 2 aceptada, 3 cancelada. */
export interface IDoctorAppointment {
  id: number;
  patientId: number;
  dateQuery: string;
  motive?: string;
  diagnostic?: string | null;
  observations?: string | null;
  statusId: number;
  totalCost?: number | null;
  wasPaid?: boolean | null;
  patient?: {id: number; firstName: string; lastName: string; phone?: string};
}

/** Ficha editable de una cita (el doctor puede dejar comentarios en `observations`). */
export interface IAppointmentFicha {
  motive: string;
  diagnostic: string;
  observations: string;
  totalCost: number | null;
  wasPaid: boolean;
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

export interface IDoctorProfile {
  id: number;
  firstName: string;
  lastName: string;
  specialty?: string;
  /** 1 libre, 2 ocupado, 3 no disponible. */
  availabilityStatusId: number;
}

export interface IPatientLite {
  id: number;
  firstName: string;
  lastName: string;
  phone?: string;
  ci?: string;
}

export interface INewPatient {
  firstName: string;
  lastName: string;
  phone: string;
  ci: string;
  nit: string;
  departamentId: number;
  cityId: number;
  genderId: number;
  doctorId?: number;
}

export interface INewAppointment {
  patientId: number;
  date: Date;
  time: string;
  motive: string;
  diagnostic?: string;
  observations?: string;
  totalCost?: number;
  wasPaid: boolean;
  /** El backend avisa al paciente 1 hora antes. */
  autoReminder: boolean;
}

/** Diente registrado en una cita (opcional). `toothCode` usa numeración FDI. */
export interface IToothRecord {
  id?: number;
  clinicalHistoryId?: number;
  toothCode: number;
  /** 1 sano, 2 caries, 3 tratado, 4 ausente. */
  conditionId: number;
  procedure?: string | null;
  surface?: string | null;
  notes?: string | null;
  /** Solo en el historial del paciente. */
  dateQuery?: string;
  motive?: string | null;
}

class DoctorPanelService extends BaseService {
  /** Dientes de una cita; vacío si la cita no registró ninguno. */
  async getAppointmentTeeth(id: number): Promise<IToothRecord[]> {
    return (await this.get<IToothRecord[]>(`api/doctor/clinical-history/${id}/teeth`)) ?? [];
  }

  /** Reemplaza los dientes de la cita. Lista vacía = sin dientes. */
  saveAppointmentTeeth(id: number, teeth: IToothRecord[]) {
    return this.put(`api/doctor/clinical-history/${id}/teeth`, {
      teeth: teeth.map(t => ({
        toothCode: t.toothCode,
        conditionId: t.conditionId,
        procedure: t.procedure?.trim() || null,
        surface: t.surface?.trim() || null,
        notes: t.notes?.trim() || null,
      })),
    });
  }

  /** Historial dental del paciente, de la cita más reciente a la más antigua. */
  async getPatientTeeth(patientId: number): Promise<IToothRecord[]> {
    return (await this.get<IToothRecord[]>(`api/doctor/patient/${patientId}/teeth`)) ?? [];
  }

  /** Citas del doctor logueado entre dos fechas (inclusive). */
  async getAppointments(from: Date, to: Date, limit = 100): Promise<IDoctorAppointment[]> {
    const res = await this.get<{data?: {clinicalHistorys?: IDoctorAppointment[]}}>(
      `api/doctor/clinical-history?Limit=${limit}&Page=0&DateInit=${ymd(from)}&DateEnd=${ymd(to)}`,
    );
    return (res?.data?.clinicalHistorys ?? [])
      .filter(Boolean)
      .sort((a, b) => a.dateQuery.localeCompare(b.dateQuery));
  }

  /** Últimas historias clínicas del doctor logueado, de la más reciente a la más antigua. */
  async getRecentHistories(limit = 30): Promise<IDoctorAppointment[]> {
    const res = await this.get<{data?: {clinicalHistorys?: IDoctorAppointment[]}}>(
      `api/doctor/clinical-history?Limit=${limit}&Page=0`,
    );
    return (res?.data?.clinicalHistorys ?? [])
      .filter(Boolean)
      .sort((a, b) => b.dateQuery.localeCompare(a.dateQuery));
  }

  /** Guarda motivo, diagnóstico, comentarios, costo y pago de la cita. */
  updateFicha(id: number, f: IAppointmentFicha) {
    return this.put(`api/patient/clinical-history/${id}/gestionary`, {
      motive: f.motive.trim(),
      diagnostic: f.diagnostic.trim(),
      observations: f.observations.trim(),
      totalCost: f.totalCost,
      wasPaid: f.wasPaid,
    });
  }

  getProfile() {
    return this.get<IDoctorProfile>('api/doctor/me');
  }

  setAvailability(availabilityStatusId: number) {
    return this.put('api/doctor/availability', {availabilityStatusId});
  }

  async getPatients(search = ''): Promise<IPatientLite[]> {
    const res = await this.get<IPatientLite[]>(
      `api/patient/by-doctor?Limit=200&Page=0&ReturnImage=false&Search=${encodeURIComponent(search)}`,
    );
    return res ?? [];
  }

  /** Alta de paciente hecha por el doctor: queda asignado a él (usuario = C.I., contraseña = celular). */
  createPatient(p: INewPatient) {
    return this.post('api/patient', {
      ...p,
      firstName: p.firstName.trim(),
      lastName: p.lastName.trim(),
      phone: p.phone.trim(),
      ci: p.ci.trim(),
      nit: p.nit.trim() || null,
    });
  }

  /** El backend la crea ya aceptada y avisa al paciente. La hora va "tal cual" (Bolivia). */
  async createAppointment(a: INewAppointment) {
    const res = await this.post<{httpCode?: string; message?: string}>('api/doctor/clinical-history', {
      dateQuery: `${ymd(a.date)}T${a.time}:00`,
      optionId: 0,
      patientId: a.patientId,
      motive: a.motive.trim(),
      diagnostic: a.diagnostic?.trim() ?? '',
      observations: a.observations?.trim() ?? '',
      totalCost: a.totalCost ?? null,
      wasPaid: a.wasPaid,
      autoReminder: a.autoReminder,
    });
    return res;
  }

  accept(id: number, autoReminder: boolean) {
    return this.put(`api/doctor/clinical-history/${id}/acept`, {autoReminder});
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
