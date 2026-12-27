import {BaseService} from '../../../shared/services/base.service';

/** Archivo del expediente. `url` es null si el backend lo guardó en su base: se obtiene con /download. */
export interface IClinicalFile {
  id: number;
  patientClinicalRecordId: number;
  clinicalHistoryId?: number | null;
  fileName: string;
  contentType: string;
  url?: string | null;
  createdAt: string;
}

export interface ILocalPhoto {
  uri: string;
  name: string;
  type: string;
}

export interface IPhotoSource {
  uri: string;
  headers?: Record<string, string>;
}

const BASE = 'api/doctor/clinical-records';

class ClinicalPhotoService extends BaseService {
  /** Fotos del paciente (solo las del doctor logueado). Con `clinicalHistoryId`, solo las de esa cita. */
  async getPhotos(patientId: number, clinicalHistoryId?: number): Promise<IClinicalFile[]> {
    const records = await this.get<{id: number}[]>(`${BASE}?patientId=${patientId}&limit=1`);
    if (!records?.length) return [];
    const filter = clinicalHistoryId ? `&clinicalHistoryId=${clinicalHistoryId}` : '';
    const files = await this.get<IClinicalFile[]>(`${BASE}/${records[0].id}/files?limit=100${filter}`);
    return (files ?? []).filter(f => f.contentType.startsWith('image/'));
  }

  /** Crea el expediente del paciente, o devuelve el que ya existe. */
  async ensureRecord(patientId: number): Promise<number> {
    return (await this.post<{id: number}>(BASE, {patientId})).id;
  }

  uploadPhoto(recordId: number, photo: ILocalPhoto, clinicalHistoryId?: number): Promise<IClinicalFile> {
    const form = new FormData();
    form.append('file', photo as any);
    if (clinicalHistoryId) form.append('clinicalHistoryId', String(clinicalHistoryId));
    return this.upload<IClinicalFile>(`${BASE}/${recordId}/files`, form);
  }

  deletePhoto(file: IClinicalFile) {
    return this.delete(`${BASE}/${file.patientClinicalRecordId}/files/${file.id}`);
  }

  /** Origen para <Image>. `size` pide a Cloudinary una miniatura cuadrada para no bajar la foto completa. */
  async getSource(file: IClinicalFile, size?: number): Promise<IPhotoSource> {
    if (file.url) {
      const transform = size ? `c_fill,w_${size},h_${size},q_auto,f_auto` : 'q_auto,f_auto';
      return {uri: file.url.replace('/image/upload/', `/image/upload/${transform}/`)};
    }
    const {headers} = await this.getHttpOptions();
    return {
      uri: `${this.getBaseUri()}${BASE}/${file.patientClinicalRecordId}/files/${file.id}/download`,
      headers: headers as Record<string, string> | undefined,
    };
  }
}

export const clinicalPhotoService = new ClinicalPhotoService();
