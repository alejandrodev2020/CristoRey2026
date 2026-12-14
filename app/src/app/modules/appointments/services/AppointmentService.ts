import {BaseService} from '../../../shared/services/base.service';

export interface IAppointment {
  id: number;
  dateQuery: string;
  motive?: string;
  statusId: number;
  doctor?: {id: number; firstName: string; lastName: string; specialty?: string; ubication?: string};
}

export const STATUS_LABEL: Record<number, string> = {1: 'Pendiente', 2: 'Aceptada', 3: 'Cancelada'};

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

class AppointmentService extends BaseService {
  /** Horas ya ocupadas del doctor ese día, como "HH:mm". */
  async getBookedHours(doctorId: number, date: Date): Promise<string[]> {
    const res = await this.get<{hour: string}[]>(`api/doctor/${doctorId}/appointments?Date=${ymd(date)}`);
    return (res ?? []).map(r => String(r.hour).slice(0, 5));
  }

  /** La hora va "tal cual" (hora de Bolivia): el backend la interpreta en America/La_Paz. */
  async create(data: {doctorId: number; optionId?: number; date: Date; time: string}) {
    return this.post<{message?: string}>('api/patient/clinical-history', {
      dateQuery: `${ymd(data.date)}T${data.time}:00`,
      // Sin síntoma el backend exige un motivo escrito (optionId = 0).
      optionId: data.optionId ?? 0,
      motive: data.optionId ? undefined : 'Consulta general',
      doctorId: data.doctorId,
      // La base no admite NULL en estos campos; los completa después el doctor.
      diagnostic: '',
      observations: '',
    });
  }

  async getMine(limit = 30): Promise<IAppointment[]> {
    const res = await this.get<{data?: {clinicalHistorys?: IAppointment[]}}>(
      `api/patient/clinical-history?Limit=${limit}&Page=0`,
    );
    return (res?.data?.clinicalHistorys ?? []).filter(Boolean);
  }
}

export const appointmentService = new AppointmentService();
