import AsyncStorage from '@react-native-async-storage/async-storage';
import {BaseService} from '../../../shared/services/base.service';
import {tokenStorage} from '../../auth/services/TokenStorage';

export type Picture = {uri: string; headers?: {[key: string]: string}};

/** "Option" del backend: un síntoma que el paciente puede elegir. */
export interface ISymptom {
  id: number;
  title: string;
  description?: string;
  code?: string;
  /** Imagen en base64 (sin prefijo data:). Solo la manda un backend sin fotos aparte. */
  picture?: string;
  hasPicture?: boolean;
  pictureVersion?: string;
  /** Lista para usar en <Image source>. */
  image?: Picture;
}

export interface ISymptomItem extends ISymptom {
  optionId: number;
}

/** Lo guardado en el teléfono se vuelve a pedir pasada una semana. */
const TTL = 7 * 24 * 60 * 60 * 1000;

type Stored<T> = {at: number; data: T[]};

class SymptomService extends BaseService {
  /** Con `search`, el backend filtra por título, descripción, diagnóstico y tratamiento. */
  async getAll(limit = 50, search = '', refresh = false): Promise<ISymptom[]> {
    const url = 'api/options/list?Limit=50&Page=0&IncludePicture=false';
    const list = search.trim()
      ? (await this.get<ISymptom[]>(`${url}&Search=${encodeURIComponent(search.trim())}`)) ?? []
      : await this.catalog<ISymptom>(url, refresh);
    return (await this.withImages(list, 'api/options')).slice(0, limit);
  }

  async getDiagnostics(id: number): Promise<ISymptomItem[]> {
    const list = await this.catalog<ISymptomItem>(`api/options/${id}/diasnostic/list?IncludePicture=false`);
    return this.withImages(list, 'api/options/diasnostic');
  }

  async getTreatments(id: number): Promise<ISymptomItem[]> {
    const list = await this.catalog<ISymptomItem>(`api/options/${id}/tratament/list?IncludePicture=false`);
    return this.withImages(list, 'api/options/tratament');
  }

  /**
   * Primero lo guardado en el teléfono. Si tiene más de una semana se muestra igual y se
   * actualiza en segundo plano; `refresh` obliga a pedirlo ahora.
   */
  private async catalog<T extends ISymptom>(url: string, refresh = false): Promise<T[]> {
    const key = `catalog:v1:${this.getBaseUri()}${url}`;
    let stored: Stored<T> | null = null;
    try {
      const raw = await AsyncStorage.getItem(key);
      stored = raw ? JSON.parse(raw) : null;
    } catch {}

    const download = async () => {
      const data = (await this.get<T[]>(url)) ?? [];
      // Un backend anterior manda las fotos dentro: pesa demasiado para AsyncStorage.
      if (data.length && !data.some(x => x.picture)) {
        await AsyncStorage.setItem(key, JSON.stringify({at: Date.now(), data})).catch(() => {});
      }
      return data;
    };

    if (stored && !refresh) {
      if (Date.now() - stored.at > TTL) download().catch(() => {});
      return stored.data;
    }
    try {
      return await download();
    } catch (error) {
      if (stored) return stored.data; // sin conexión se sigue viendo lo anterior
      throw error;
    }
  }

  /** Las fotos se piden aparte y Android las guarda en disco; la versión cambia la dirección. */
  private async withImages<T extends ISymptom>(list: T[], path: string): Promise<T[]> {
    const token = await tokenStorage.get();
    const headers = token ? {Authorization: `Bearer ${token}`} : undefined;
    return list.map(item => {
      if (item.picture) return {...item, image: {uri: `data:image/jpeg;base64,${item.picture}`}};
      if (!item.pictureVersion) return item;
      return {...item, image: {uri: `${this.getBaseUri()}${path}/${item.id}/picture?v=${item.pictureVersion}`, headers}};
    });
  }
}

export const symptomService = new SymptomService();
