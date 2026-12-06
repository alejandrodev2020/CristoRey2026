import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBiometrics from 'react-native-biometrics';

const BIOMETRIC_ENABLED_KEY = 'midentista.biometric-enabled';
const BIOMETRIC_ASKED_KEY = 'midentista.biometric-asked';
const biometrics = new ReactNativeBiometrics({allowDeviceCredentials: false});

class BiometricAuthService {
  async isAvailable(): Promise<boolean> {
    try {
      return (await biometrics.isSensorAvailable()).available;
    } catch {
      return false;
    }
  }

  async isEnabled(): Promise<boolean> {
    return (await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY)) === 'true';
  }

  async wasAsked(): Promise<boolean> {
    return (await AsyncStorage.getItem(BIOMETRIC_ASKED_KEY)) === 'true';
  }

  /** Pide la huella una vez para confirmar que funciona y la activa. */
  async enable(): Promise<boolean> {
    await AsyncStorage.setItem(BIOMETRIC_ASKED_KEY, 'true');
    if (!(await this.isAvailable())) return false;
    const ok = await this.prompt('Activar acceso con huella');
    if (ok) await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
    return ok;
  }

  async disable(): Promise<void> {
    await AsyncStorage.removeItem(BIOMETRIC_ENABLED_KEY);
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
