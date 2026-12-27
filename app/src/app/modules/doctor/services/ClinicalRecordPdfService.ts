import {Platform} from 'react-native';
import ReactNativeBlobUtil, {FetchBlobResponse} from 'react-native-blob-util';
import Share from 'react-native-share';
import {authSessionEvents} from '../../auth/services/AuthSessionEvents';
import {BaseService} from '../../../shared/services/base.service';

const PDF = 'application/pdf';
/** Generarlo descarga las fotos en el servidor: puede tardar más que una consulta normal. */
const TIMEOUT = 120000;

class ClinicalRecordPdfService extends BaseService {
  /** Descarga el expediente a la caché privada. Usa siempre el mismo archivo para no acumular datos clínicos. */
  async download(patientId: number): Promise<string> {
    const {headers} = await this.getHttpOptions();
    let response: FetchBlobResponse;
    try {
      // Sin `path`: en la 0.24.10, bajar directo a un archivo en Android se corta tras el primer bloque.
      response = await ReactNativeBlobUtil.config({timeout: TIMEOUT}).fetch(
        'GET',
        `${this.getBaseUri()}api/doctor/clinical-records/patient/${patientId}/pdf`,
        headers as Record<string, string> | undefined,
      );
    } catch (e: any) {
      if (__DEV__) console.warn('[PDF]', e?.message);
      throw new Error('No se pudo descargar el expediente. Revisa tu internet.');
    }
    const {status} = response.info();
    if (status === 401) authSessionEvents.unauthorized();
    if (status !== 200) {
      throw new Error(status === 404 ? 'Este paciente no tiene atenciones ni expediente contigo.' : 'No se pudo generar el expediente.');
    }
    const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/expediente-clinico.pdf`;
    await ReactNativeBlobUtil.fs.writeFile(path, response.base64(), 'base64');
    return path;
  }

  async view(path: string): Promise<void> {
    if (Platform.OS === 'ios') {
      ReactNativeBlobUtil.ios.previewDocument(path);
      return;
    }
    try {
      await ReactNativeBlobUtil.android.actionViewIntent(path, PDF);
    } catch {
      throw new Error('No hay una aplicación para ver PDF en este teléfono. Prueba con Compartir.');
    }
  }

  async share(path: string): Promise<void> {
    await Share.open({url: `file://${path}`, type: PDF, failOnCancel: false});
  }
}

export const clinicalRecordPdfService = new ClinicalRecordPdfService();
