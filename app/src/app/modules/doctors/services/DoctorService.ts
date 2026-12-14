import {BaseService} from '../../../shared/services/base.service';

export interface IDoctor {
  id: number;
  firstName: string;
  lastName: string;
  phone?: string;
  specialty?: string;
  ubication?: string;
  /** Coordenadas de la clínica; 0 cuando no se registraron. */
  latitude?: number;
  longitude?: number;
  /** Enlace de Google Maps. */
  link?: string;
  /** Foto en base64 (sin prefijo data:). */
  photo?: string;
  isEmergency?: boolean;
  /** Horario de atención "HH:mm" (opcional). */
  scheduleStart?: string | null;
  scheduleEnd?: string | null;
  reviewsCount?: number;
  isActive?: boolean;
}

interface DoctorListResponse {
  listSale: IDoctor[];
  total: number;
}

class DoctorService extends BaseService {
  /** Doctores activos para el home del paciente. */
  async getActive(limit = 10): Promise<IDoctor[]> {
    const res = await this.get<DoctorListResponse>(`api/doctor/list?Limit=${limit}&Page=0&OnlyActive=true`);
    return res.listSale ?? [];
  }

  /** Solo los doctores activos marcados para emergencias. */
  async getEmergency(limit = 50): Promise<IDoctor[]> {
    const res = await this.get<DoctorListResponse>(`api/doctor/list?Limit=${limit}&Page=0&OnlyActive=true&IsEmergency=true`);
    return (res.listSale ?? []).filter(d => d.isEmergency);
  }
}

export const doctorService = new DoctorService();
