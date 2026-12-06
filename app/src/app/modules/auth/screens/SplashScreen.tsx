import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {StackActions} from '@react-navigation/native';
import {AuthStackParamList} from '../routes/AuthRoutes';
import {sessionRestoreService} from '../services/SessionRestoreService';
import {pushNotificationService} from '../../../core/notifications/PushNotificationService';
import {AppTheme} from '../../../core/themes/colors';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import Logo from '../../../shared/components/Logo';

type Props = NativeStackScreenProps<AuthStackParamList, 'Splash'>;

export default function SplashScreen({navigation}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [locked, setLocked] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const start = useCallback(async () => {
    setLocked(false);
    const result = await sessionRestoreService.restore();
    if (result === 'authenticated') {
      navigation.getParent()?.dispatch(StackActions.replace('MainApp'));
      pushNotificationService.register().catch(() => {});
    } else if (result === 'locked') {
      setLocked(true);
    } else {
      navigation.replace('Login');
    }
  }, [navigation]);

  useEffect(() => {
    start().catch(() => navigation.replace('Login'));
  }, [start, attempt, navigation]);

  return (
    <View style={styles.container}>
      <AuthBackground />
      <Logo size={56} />
      {locked ? (
        <>
          <Text style={styles.message}>Tu sesión sigue guardada. Desbloquea con tu huella para continuar.</Text>
          <Pressable style={styles.button} onPress={() => setAttempt(value => value + 1)}>
            <Text style={styles.buttonText}>Desbloquear</Text>
          </Pressable>
          <Pressable onPress={() => navigation.replace('Login')}>
            <Text style={styles.link}>Usar mi contraseña</Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator style={styles.spinner} color={theme.colors.primary} />
      )}
    </View>
  );
}

const createStyles = ({colors}: AppTheme) =>
  StyleSheet.create({
    container: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: 24},
    spinner: {marginTop: 28},
    message: {marginTop: 28, textAlign: 'center', fontFamily: fonts.regular, color: colors.text},
    button: {marginTop: 18, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 32},
    buttonText: {fontFamily: fonts.semibold, color: colors.onPrimary},
    link: {marginTop: 16, fontFamily: fonts.medium, color: colors.primary},
  });
