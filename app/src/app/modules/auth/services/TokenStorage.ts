import * as Keychain from 'react-native-keychain';

const service = 'com.midentista.session';

/**
 * El JWT vive en Keychain/Keystore, no en AsyncStorage: la huella solo
 * protege algo si el token no está en texto plano.
 */
export const tokenStorage = {
  async save(userName: string, token: string) {
    await Keychain.setGenericPassword(userName, token, {
      service,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async get(): Promise<string | null> {
    const credentials = await Keychain.getGenericPassword({service});
    return credentials ? credentials.password : null;
  },
  async clear() {
    await Keychain.resetGenericPassword({service});
  },
};

/** Lee el `exp` (segundos) del JWT. Devuelve null si no se puede leer. */
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse((globalThis as any).atob(payload));
    return typeof json.exp === 'number' ? json.exp : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, skewSeconds = 60): boolean {
  const exp = getTokenExpiry(token);
  if (exp === null) return false; // el backend decidirá con un 401
  return exp - skewSeconds <= Date.now() / 1000;
}
