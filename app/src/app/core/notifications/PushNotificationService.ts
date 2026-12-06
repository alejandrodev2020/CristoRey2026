import {
  AuthorizationStatus,
  deleteToken,
  getMessaging,
  getToken,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission,
} from '@react-native-firebase/messaging';
import {Linking, PermissionsAndroid, Platform} from 'react-native';
import {Alert} from '../../shared/components/app-alert/AppAlert';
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
  async register(): Promise<'ok' | 'denied' | 'error'> {
    if (!(await this.requestPermission())) return 'denied';
    const messaging = getMessaging();
    if (Platform.OS === 'ios') await registerDeviceForRemoteMessages(messaging);
    let token: string;
    try {
      token = await getToken(messaging);
      if (!token) return 'error';
      await this.sendToken(token);
    } catch (error: any) {
      console.warn('[FCM] No se pudo registrar el dispositivo:', error?.message);
      return 'error';
    }

    this.unsubscribeTokenRefresh?.();
    this.unsubscribeTokenRefresh = onTokenRefresh(messaging, newToken => {
      this.sendToken(newToken).catch(error => {
        console.warn('[FCM] No se pudo enviar el token renovado:', error?.message);
      });
    });
    return 'ok';
  }

  /** Pide el permiso y registra el token; si el usuario lo bloqueó, ofrece abrir los ajustes. */
  async registerWithPrompt(): Promise<void> {
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33 &&
        !(await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS))) {
      // Explicación previa: Android solo muestra el permiso del sistema una vez.
      const accepted = await new Promise<boolean>(resolve =>
        Alert.alert(
          'Activa las notificaciones',
          'Te avisaremos de tus citas, recordatorios y mensajes de la clínica.',
          [{text: 'Ahora no', style: 'cancel', onPress: () => resolve(false)}, {text: 'Activar', onPress: () => resolve(true)}],
          {cancelable: false, variant: 'notification'},
        ),
      );
      if (!accepted) return;
    }
    const status = await this.register();
    if (status !== 'denied') return;
    Alert.alert(
      'Notificaciones desactivadas',
      'Sin notificaciones no te avisaremos de tus citas ni de mensajes de la clínica. Puedes activarlas en los ajustes.',
      [{text: 'Ahora no', style: 'cancel'}, {text: 'Abrir ajustes', onPress: () => Linking.openSettings()}],
      {variant: 'notification'},
    );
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
