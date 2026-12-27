import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { BaseService } from 'app/shared/services/base.service';
import { AuthStorageService } from 'app/modules/auth/services/authStorage.service';

/** Archivo del expediente. `url` es null si el backend lo guardó en su base: se obtiene con /download. */
export interface ClinicalFile {
  id: number;
  patientClinicalRecordId: number;
  clinicalHistoryId?: number | null;
  fileName: string;
  contentType: string;
  url?: string | null;
  createdAt: string;
}

const MAX_SIDE = 1600;

@Injectable({ providedIn: 'root' })
export class ClinicalPhotoService extends BaseService {
  private get base() { return `${this.baseUri}api/doctor/clinical-records`; }

  constructor(http: HttpClient, authStorage: AuthStorageService) {
    super(http, authStorage);
  }

  /** Fotos del paciente (solo las del doctor logueado). Con `clinicalHistoryId`, solo las de esa cita. */
  async getPhotos(patientId: number, clinicalHistoryId?: number): Promise<ClinicalFile[]> {
    const records = await firstValueFrom(
      this.http.get<{ id: number }[]>(`${this.base}?patientId=${patientId}&limit=1`, this.getHttpOptions()));
    if (!records?.length) { return []; }
    const filter = clinicalHistoryId ? `&clinicalHistoryId=${clinicalHistoryId}` : '';
    const files = await firstValueFrom(
      this.http.get<ClinicalFile[]>(`${this.base}/${records[0].id}/files?limit=100${filter}`, this.getHttpOptions()));
    return (files ?? []).filter((f) => f.contentType.startsWith('image/'));
  }

  /** Crea el expediente del paciente, o devuelve el que ya existe. */
  async ensureRecord(patientId: number): Promise<number> {
    const record = await firstValueFrom(this.http.post<{ id: number }>(this.base, { patientId }, this.getHttpOptions()));
    return record.id;
  }

  async uploadPhoto(recordId: number, photo: File, clinicalHistoryId?: number): Promise<ClinicalFile> {
    const form = new FormData();
    const { blob, name } = await this.shrink(photo);
    form.append('file', blob, name);
    if (clinicalHistoryId) { form.append('clinicalHistoryId', String(clinicalHistoryId)); }
    return firstValueFrom(this.http.post<ClinicalFile>(`${this.base}/${recordId}/files`, form, this.getHttpOptions()));
  }

  deletePhoto(file: ClinicalFile): Promise<unknown> {
    return firstValueFrom(
      this.http.delete(`${this.base}/${file.patientClinicalRecordId}/files/${file.id}`, this.getHttpOptions()));
  }

  /** URL de Cloudinary. `size` pide una miniatura cuadrada para no bajar la foto completa. */
  cloudUrl(file: ClinicalFile, size?: number): string {
    const transform = size ? `c_fill,w_${size},h_${size},q_auto,f_auto` : 'q_auto,f_auto';
    return file.url!.replace('/image/upload/', `/image/upload/${transform}/`);
  }

  /** Contenido de una foto guardada en la base: requiere el token, por eso no sirve un <img src> directo. */
  download(file: ClinicalFile): Promise<Blob> {
    return firstValueFrom(this.http.get(
      `${this.base}/${file.patientClinicalRecordId}/files/${file.id}/download`,
      { ...this.getHttpOptions(), responseType: 'blob' }));
  }

  /** Reduce fotos grandes, igual que la app. Si el navegador no puede leerla se envía tal cual y valida el servidor. */
  private async shrink(photo: File): Promise<{ blob: Blob; name: string }> {
    const original = { blob: photo, name: photo.name };
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(photo);
    } catch {
      return original;
    }
    const scale = MAX_SIDE / Math.max(bitmap.width, bitmap.height);
    if (scale >= 1) { bitmap.close(); return original; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; // JPEG no tiene transparencia
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    return blob ? { blob, name: photo.name.replace(/\.[^.]+$/, '') + '.jpg' } : original;
  }
}
