import {
  AuthorizationStatus,
  deleteToken,
  getMessaging,
  getToken,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission,
} from '@react-native-firebase/messaging';
import {PermissionsAndroid, Platform} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {BaseService} from '../../shared/services/base.service';

class PushNotificationService extends BaseService {
  private unsubscribeTokenRefresh?: () => void;

  private async requestPermission(): Promise<boolean> {
    if (Platform.OS === 'android') {
      if (Number(Platform.Version) < 33) return true;
      const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
    const status = await requestPermission(getMessaging());
    return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
  }

  /** PUT api/auth/register-device: el backend toma el usuario del JWT. */
  private async sendToken(deviceToken: string) {
    await this.put('api/auth/register-device', {
      device: await DeviceInfo.getDeviceName(),
      deviceToken,
      platform: Platform.OS,
      systemVersion: String(Platform.Version),
    });
  }

  /**
   * Debe llamarse después de CADA inicio de sesión y desbloqueo: el token FCM
   * puede seguir asociado a otro usuario que usó antes este teléfono.
   */
  async register(): Promise<boolean> {
    if (!(await this.requestPermission())) return false;
    const messaging = getMessaging();
    if (Platform.OS === 'ios') await registerDeviceForRemoteMessages(messaging);
    const token = await getToken(messaging);
    if (!token) return false;
    await this.sendToken(token);

    this.unsubscribeTokenRefresh?.();
    this.unsubscribeTokenRefresh = onTokenRefresh(messaging, newToken => {
      this.sendToken(newToken).catch(error => {
        console.warn('[FCM] No se pudo enviar el token renovado:', error?.message);
      });
    });
    return true;
  }

  /** Al cerrar sesión: el teléfono deja de recibir las notificaciones del usuario. */
  async unregister() {
    this.unsubscribeTokenRefresh?.();
    this.unsubscribeTokenRefresh = undefined;
    try {
      await deleteToken(getMessaging());
    } catch (error: any) {
      console.warn('[FCM] No se pudo borrar el token:', error?.message);
    }
  }
}

export const pushNotificationService = new PushNotificationService();
