import {PermissionsAndroid, Platform} from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export interface ICoords {
  latitude: number;
  longitude: number;
}

async function hasPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    // iOS muestra su propio aviso al pedir la posición.
    return true;
  }
  const {ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION} = PermissionsAndroid.PERMISSIONS;
  const result = await PermissionsAndroid.requestMultiple([ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION]);
  return Object.values(result).includes(PermissionsAndroid.RESULTS.GRANTED);
}

function getPosition(enableHighAccuracy: boolean): Promise<ICoords> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      ({coords}) => resolve({latitude: coords.latitude, longitude: coords.longitude}),
      reject,
      {enableHighAccuracy, timeout: 10000, maximumAge: 5 * 60 * 1000},
    );
  });
}

/** Posición del celular, o null si no hay permiso o no se pudo obtener. No se envía al servidor. */
export async function getCurrentCoords(): Promise<ICoords | null> {
  try {
    if (!(await hasPermission())) return null;
    // Primero la ubicación por red (rápida); si no responde, con GPS.
    return await getPosition(false).catch(() => getPosition(true));
  } catch {
    return null;
  }
}

/** Distancia en línea recta (haversine), en km. */
export function distanceKm(a: ICoords, b: ICoords): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round(km * 100) * 10)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}
