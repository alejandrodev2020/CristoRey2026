import React, {useEffect, useMemo} from 'react';
import {StatusBar} from 'react-native';
import AppAlertProvider, {Alert} from '../shared/components/app-alert/AppAlert';
import {DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {getMessaging, onMessage} from '@react-native-firebase/messaging';
import FlashMessage, {showMessage} from 'react-native-flash-message';
import {AuthModuleNavigator} from '../modules/auth/AuthModule';
import {MainAppNavigator} from '../modules/MainAppNavigator';
import {RootStackParamList} from './RootRoutes';
import {authSessionEvents} from '../modules/auth/services/AuthSessionEvents';
import {logoutService} from '../modules/auth/services/LogoutService';
import {useTheme} from '../core/themes/useTheme';

const RootStack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const {mode, colors} = useTheme();
  const isDark = mode === 'dark';
  // Claro/oscuro según el teléfono; evita el destello blanco al navegar en modo oscuro.
  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [isDark, colors]);

  // Un 401 (JWT vencido o revocado) cierra la sesión y pide la contraseña otra vez.
  useEffect(() => {
    let handling = false;
    return authSessionEvents.subscribe(() => {
      if (handling) return;
      handling = true;
      logoutService.logout().finally(() => {
        if (navigationRef.isReady()) {
          navigationRef.resetRoot({index: 0, routes: [{name: 'Auth', params: {screen: 'Login'}}]});
        }
        Alert.alert('Sesión finalizada', 'Tu sesión venció. Ingresa nuevamente.');
        setTimeout(() => {
          handling = false;
        }, 1500);
      });
    });
  }, [navigationRef]);

  // Notificaciones con la app abierta.
  useEffect(() => {
    try {
      return onMessage(getMessaging(), message => {
        showMessage({
          message: message.notification?.title || 'Nueva notificación',
          description: message.notification?.body,
          type: 'info',
        });
      });
    } catch (error: any) {
      // Sin google-services.json Firebase no inicializa; la app debe seguir funcionando.
      console.warn('[FCM] Firebase no disponible:', error?.message);
      return undefined;
    }
  }, []);

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
      <RootStack.Navigator initialRouteName="Auth" screenOptions={{headerShown: false}}>
        <RootStack.Screen name="Auth" component={AuthModuleNavigator} />
        <RootStack.Screen name="MainApp" component={MainAppNavigator} />
      </RootStack.Navigator>
      <FlashMessage position="top" />
      <AppAlertProvider />
    </NavigationContainer>
  );
}
