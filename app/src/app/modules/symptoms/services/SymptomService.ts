import {BaseService} from '../../../shared/services/base.service';

/** "Option" del backend: un síntoma que el paciente puede elegir. */
export interface ISymptom {
  id: number;
  title: string;
  description?: string;
  code?: string;
  /** Imagen en base64 (sin prefijo data:). */
  picture?: string;
  hasPicture?: boolean;
}

export interface ISymptomItem extends ISymptom {
  optionId: number;
}

class SymptomService extends BaseService {
  async getAll(limit = 50): Promise<ISymptom[]> {
    return (await this.get<ISymptom[]>(`api/options/list?Limit=${limit}&Page=0`)) ?? [];
  }

  async getDiagnostics(id: number): Promise<ISymptomItem[]> {
    return (await this.get<ISymptomItem[]>(`api/options/${id}/diasnostic/list`)) ?? [];
  }

  async getTreatments(id: number): Promise<ISymptomItem[]> {
    return (await this.get<ISymptomItem[]>(`api/options/${id}/tratament/list`)) ?? [];
  }
}

export const symptomService = new SymptomService();

export const pictureUri = (picture?: string) => (picture ? `data:image/jpeg;base64,${picture}` : undefined);
