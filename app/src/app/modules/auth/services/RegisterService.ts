import {BaseService} from '../../../shared/services/base.service';

export type RegisterPatientRequest = {
  firstName: string;
  lastName: string;
  ci: string;
  phone: string;
  departamentId: number;
  cityId: number;
};

class RegisterService extends BaseService {
  /** Endpoint público: crea el paciente y su usuario (usuario = C.I., contraseña = teléfono). */
  register(request: RegisterPatientRequest) {
    return this.post('api/patient', request, false);
  }
}

export const registerService = new RegisterService();
