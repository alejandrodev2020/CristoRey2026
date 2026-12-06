/** Respuesta de POST api/auth/user/loggin (AuthUserModel del backend). */
export interface IAuthUser {
  id: number;
  firstName: string;
  lastName: string;
  phone?: string;
  ci?: string;
  avatar?: string;
  userName: string;
  isAdmin: boolean;
  isActive: boolean;
  token: string;
  authRole?: {id: number; name: string};
}

export type SignInRequest = {userName: string; userKey: string};
