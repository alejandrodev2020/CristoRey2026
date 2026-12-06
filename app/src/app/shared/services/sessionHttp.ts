import axios, {AxiosRequestConfig} from 'axios';
import {authSessionEvents} from '../../modules/auth/services/AuthSessionEvents';

/**
 * Cliente HTTP único. Sin refresh token: ante un 401 con sesión iniciada
 * se cierra la sesión y se pide la contraseña de nuevo (opción A).
 */
async function request<T>(config: AxiosRequestConfig) {
  try {
    return await axios.request<T>({timeout: 30000, ...config});
  } catch (error: any) {
    if (error?.response?.status === 401 && config.headers?.Authorization) {
      authSessionEvents.unauthorized();
    }
    throw error;
  }
}

export const sessionHttp = {
  get: <T>(url: string, config: AxiosRequestConfig = {}) => request<T>({...config, url, method: 'GET'}),
  post: <T>(url: string, data?: unknown, config: AxiosRequestConfig = {}) => request<T>({...config, url, data, method: 'POST'}),
  put: <T>(url: string, data?: unknown, config: AxiosRequestConfig = {}) => request<T>({...config, url, data, method: 'PUT'}),
  delete: <T>(url: string, config: AxiosRequestConfig = {}) => request<T>({...config, url, method: 'DELETE'}),
};
