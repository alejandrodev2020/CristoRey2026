import {pushNotificationService} from '../../../core/notifications/PushNotificationService';
import {authService} from './AuthService';
import {biometricAuthService} from './BiometricAuthService';

export const logoutService = {
  /** El token FCM se borra con el JWT aún guardado; luego se limpia todo lo local. */
  async logout(): Promise<void> {
    await pushNotificationService.unregister();
    await biometricAuthService.disable();
    await authService.clearLocalSession();
  },
};
