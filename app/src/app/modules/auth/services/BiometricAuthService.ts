import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBiometrics from 'react-native-biometrics';

const BIOMETRIC_ENABLED_KEY = 'midentista.biometric-enabled';
const BIOMETRIC_USER_KEY = 'midentista.biometric-user';
const biometrics = new ReactNativeBiometrics({allowDeviceCredentials: false});

class BiometricAuthService {
  /** Tipo de sensor ('TouchID' | 'FaceID' | 'Biometrics') o null si no hay huella/rostro registrado. */
  async getBiometryType(): Promise<string | null> {
    try {
      const sensor = await biometrics.isSensorAvailable();
      // Algunos fabricantes Android no informan el tipo: se trata como biometría genérica.
      return sensor.available ? sensor.biometryType ?? 'Biometrics' : null;
    } catch {
      return null;
    }
  }

  async isAvailable(): Promise<boolean> {
    return Boolean(await this.getBiometryType());
  }

  getDisplayName(type: string | null): string {
    if (type === 'FaceID') return 'rostro';
    if (type === 'TouchID') return 'huella';
    return 'huella o rostro';
  }

  /** Activada para ESTE usuario: si en el teléfono entra otra persona, se vuelve a preguntar. */
  async isEnabledFor(userId: number): Promise<boolean> {
    const [enabled, owner] = await Promise.all([
      AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY),
      AsyncStorage.getItem(BIOMETRIC_USER_KEY),
    ]);
    return enabled === 'true' && owner === String(userId);
  }

  async isEnabled(): Promise<boolean> {
    return (await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY)) === 'true';
  }

  /** Pide la huella una vez para confirmar que funciona y la activa para el usuario. */
  async enable(userId: number): Promise<boolean> {
    if (!(await this.isAvailable())) return false;
    const ok = await this.prompt('Activar acceso con huella');
    if (ok) {
      await AsyncStorage.multiSet([
        [BIOMETRIC_ENABLED_KEY, 'true'],
        [BIOMETRIC_USER_KEY, String(userId)],
      ]);
    }
    return ok;
  }

  async disable(): Promise<void> {
    await AsyncStorage.multiRemove([BIOMETRIC_ENABLED_KEY, BIOMETRIC_USER_KEY]);
  }

  async unlock(): Promise<boolean> {
    return this.prompt('Desbloquear Mi Dentista');
  }

  private async prompt(promptMessage: string): Promise<boolean> {
    try {
      const result = await biometrics.simplePrompt({promptMessage, cancelButtonText: 'Cancelar'});
      return result.success;
    } catch {
      return false;
    }
  }
}

export const biometricAuthService = new BiometricAuthService();
