import {AxiosRequestConfig} from 'axios';
import {environment} from '../../../environments/environment';
import {tokenStorage} from '../../modules/auth/services/TokenStorage';
import {sessionHttp} from './sessionHttp';

export class BaseService {
  protected getBaseUri(): string {
    return environment.production ? environment.apiUrlProd : environment.apiUrlLocal;
  }

  protected async getHttpOptions(authenticated = true): Promise<AxiosRequestConfig> {
    if (!authenticated) return {};
    const token = await tokenStorage.get();
    return token ? {headers: {Authorization: `Bearer ${token}`}} : {};
  }

  async get<T>(url: string): Promise<T> {
    return (await sessionHttp.get<T>(this.getBaseUri() + url, await this.getHttpOptions())).data;
  }

  async post<T>(url: string, data?: unknown, authenticated = true): Promise<T> {
    return (await sessionHttp.post<T>(this.getBaseUri() + url, data, await this.getHttpOptions(authenticated))).data;
  }

  async put<T>(url: string, data?: unknown): Promise<T> {
    return (await sessionHttp.put<T>(this.getBaseUri() + url, data, await this.getHttpOptions())).data;
  }

  async delete<T>(url: string): Promise<T> {
    return (await sessionHttp.delete<T>(this.getBaseUri() + url, await this.getHttpOptions())).data;
  }
}
