import AsyncStorage from '@react-native-async-storage/async-storage';
import {BaseService} from '../../../shared/services/base.service';
import {IAuthUser, SignInRequest} from '../models/IAuthUser';
import {tokenStorage} from './TokenStorage';

export const USER_KEY = 'midentista.user';
export const LAST_USER_NAME_KEY = 'midentista.last-user-name';

class AuthService extends BaseService {
  async signIn(request: SignInRequest): Promise<IAuthUser> {
    const user = await this.post<IAuthUser>('api/auth/user/loggin', request, false);
    if (!user?.token) throw new Error('El servidor no devolvió un token de acceso.');
    await tokenStorage.save(user.userName, user.token);
    const {token, ...profile} = user;
    await AsyncStorage.multiSet([
      [USER_KEY, JSON.stringify(profile)],
      [LAST_USER_NAME_KEY, request.userName],
    ]);
    return user;
  }

  async getUser(): Promise<Omit<IAuthUser, 'token'> | null> {
    const value = await AsyncStorage.getItem(USER_KEY);
    return value ? JSON.parse(value) : null;
  }

  async clearLocalSession(): Promise<void> {
    await Promise.all([tokenStorage.clear(), AsyncStorage.removeItem(USER_KEY)]);
  }
}

export const authService = new AuthService();
