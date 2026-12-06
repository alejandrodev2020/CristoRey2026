import {authService} from './AuthService';
import {biometricAuthService} from './BiometricAuthService';
import {isTokenExpired, tokenStorage} from './TokenStorage';

export type RestoreResult = 'authenticated' | 'login' | 'locked';

export const sessionRestoreService = {
  async restore(): Promise<RestoreResult> {
    const token = await tokenStorage.get();
    if (!token) return 'login';

    // Sin refresh token: un JWT vencido obliga a ingresar la contraseña otra vez.
    if (isTokenExpired(token)) {
      await authService.clearLocalSession();
      return 'login';
    }

    // Con la huella activa, cancelar o fallar nunca deja pasar sin desbloquear.
    if (await biometricAuthService.isEnabled()) {
      if (!(await biometricAuthService.unlock())) return 'locked';
    }
    return 'authenticated';
  },
};
