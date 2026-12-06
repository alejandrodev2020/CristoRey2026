import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {StackActions} from '@react-navigation/native';
import {AuthStackParamList} from '../routes/AuthRoutes';
import {authService, LAST_USER_NAME_KEY} from '../services/AuthService';
import {biometricAuthService} from '../services/BiometricAuthService';
import {pushNotificationService} from '../../../core/notifications/PushNotificationService';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {colors} from '../../../core/themes/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({navigation}: Props) {
  const [userName, setUserName] = useState('');
  const [userKey, setUserKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(LAST_USER_NAME_KEY).then(value => value && setUserName(value));
  }, []);

  const offerBiometrics = async () => {
    if ((await biometricAuthService.wasAsked()) || !(await biometricAuthService.isAvailable())) return;
    await new Promise<void>(resolve =>
      Alert.alert('Acceso con huella', '¿Quieres entrar la próxima vez con tu huella?', [
        {text: 'Ahora no', style: 'cancel', onPress: () => resolve()},
        {text: 'Activar', onPress: () => biometricAuthService.enable().finally(resolve)},
      ], {cancelable: false}),
    );
  };

  const submit = async () => {
    if (!userName.trim() || !userKey) {
      setError('Ingresa tu usuario y contraseña.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await authService.signIn({userName: userName.trim(), userKey});
      // El token FCM se envía en cada login para que las notificaciones lleguen a este usuario.
      pushNotificationService.register().catch(() => {});
      await offerBiometrics();
      navigation.getParent()?.dispatch(StackActions.replace('MainApp'));
    } catch (e: any) {
      setError(getFriendlyError(e, 'No se pudo iniciar sesión.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.title}>¡Bienvenido de nuevo!</Text>
      <Text style={styles.label}>Usuario / Carnet</Text>
      <TextInput style={styles.input} value={userName} onChangeText={setUserName} autoCapitalize="none" autoCorrect={false} />
      <Text style={styles.label}>Contraseña / Celular</Text>
      <TextInput style={styles.input} value={userKey} onChangeText={setUserKey} secureTextEntry autoCapitalize="none" onSubmitEditing={submit} />
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Pressable style={[styles.button, loading && {opacity: 0.6}]} disabled={loading} onPress={submit}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Ingresar</Text>}
      </Pressable>
      <View style={{height: 24}} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.surface},
  title: {fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 24},
  label: {color: colors.textMuted, marginBottom: 6, marginTop: 12},
  input: {borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: colors.text},
  error: {color: colors.danger, marginTop: 12},
  button: {marginTop: 24, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center'},
  buttonText: {color: '#fff', fontWeight: '600', fontSize: 16},
});
