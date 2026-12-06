import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {StackActions} from '@react-navigation/native';
import {AuthStackParamList} from '../routes/AuthRoutes';
import {sessionRestoreService} from '../services/SessionRestoreService';
import {pushNotificationService} from '../../../core/notifications/PushNotificationService';
import {colors} from '../../../core/themes/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Splash'>;

export default function SplashScreen({navigation}: Props) {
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
      <Text style={styles.title}>Mi Dentista</Text>
      <Text style={styles.tagline}>Tu sonrisa, nuestra prioridad</Text>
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
        <ActivityIndicator style={{marginTop: 24}} color={colors.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, padding: 24},
  title: {fontSize: 32, fontWeight: '700', color: colors.primary},
  tagline: {marginTop: 4, color: colors.textMuted},
  message: {marginTop: 24, textAlign: 'center', color: colors.text},
  button: {marginTop: 16, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 32},
  buttonText: {color: '#fff', fontWeight: '600'},
  link: {marginTop: 16, color: colors.primary},
});
