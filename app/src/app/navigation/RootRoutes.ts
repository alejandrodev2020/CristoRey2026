import {NavigatorScreenParams} from '@react-navigation/native';
import {AuthStackParamList} from '../modules/auth/routes/AuthRoutes';
import {MainTabParamList} from '../modules/MainRoutes';

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  MainApp: NavigatorScreenParams<MainTabParamList> | undefined;
};
