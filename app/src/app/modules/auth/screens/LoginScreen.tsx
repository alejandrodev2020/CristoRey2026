import React, {useEffect, useMemo, useState} from 'react';
import {showMessage} from 'react-native-flash-message';
import {Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SvgProps} from 'react-native-svg';
import {SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {StackActions} from '@react-navigation/native';
import {AuthStackParamList} from '../routes/AuthRoutes';
import {authService, LAST_USER_NAME_KEY} from '../services/AuthService';
import {biometricAuthService} from '../services/BiometricAuthService';
import {pushNotificationService} from '../../../core/notifications/PushNotificationService';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {AppTheme} from '../../../core/themes/colors';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import Logo from '../../../shared/components/Logo';
import AppInput from '../../../shared/components/AppInput';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import AppButton from '../../../shared/components/AppButton';
import AppCheckbox from '../../../shared/components/AppCheckbox';
import {IconArrowRight, IconClock, IconDental, IconLock, IconShieldCheck, IconUsers} from '../../../shared/icons';

const tooth = require('../../../../assets/images/tooth.png');

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

/** "1" cuando el usuario marcó Recordarme: se vuelve a rellenar su usuario al abrir la app. */
const REMEMBER_KEY = 'midentista.remember-me';

function InfoChip({icon: Icon, text, theme}: {icon: React.FC<SvgProps>; text: string; theme: AppTheme}) {
  const {colors} = theme;
  return (
    <View style={[chipStyles.chip, {backgroundColor: colors.surfaceMuted, borderColor: colors.border}]}>
      <Icon width={28} height={28} color={colors.success} />
      <Text style={[chipStyles.text, {color: colors.text}]}>{text}</Text>
    </View>
  );
}

export default function LoginScreen({navigation}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const {colors} = theme;

  const [userName, setUserName] = useState('');
  const [userKey, setUserKey] = useState('');
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    AsyncStorage.multiGet([REMEMBER_KEY, LAST_USER_NAME_KEY]).then(([[, remembered], [, lastUser]]) => {
      if (remembered !== '1') return;
      setRemember(true);
      if (lastUser) setUserName(lastUser);
    });
  }, []);

  /** Como TakySoft: si el teléfono tiene huella/rostro y no está activada para este usuario, se ofrece activarla. */
  const offerBiometrics = async (userId: number) => {
    const type = await biometricAuthService.getBiometryType();
    if (!type) return;
    if (await biometricAuthService.isEnabledFor(userId)) return;
    // Otro usuario usó antes el teléfono: su huella ya no debe desbloquear esta sesión.
    await biometricAuthService.disable();

    const name = biometricAuthService.getDisplayName(type);
    await new Promise<void>(resolve =>
      Alert.alert(
        'Acceso rápido y seguro',
        `¿Deseas desbloquear Mi Dentista con tu ${name} la próxima vez?`,
        [
          {text: 'Ahora no', style: 'cancel', onPress: () => resolve()},
          {
            text: 'Activar',
            onPress: async () => {
              const ok = await biometricAuthService.enable(userId).catch(() => false);
              showMessage(
                ok
                  ? {message: `Acceso con ${name} activado`, type: 'success'}
                  : {message: 'Sesión iniciada sin biometría', description: 'No se pudo activar la huella en este momento.', type: 'warning'},
              );
              resolve();
            },
          },
        ],
        {cancelable: false, variant: 'biometric'},
      ),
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
      const user = await authService.signIn({userName: userName.trim(), userKey});
      // signIn guarda el último usuario; sin "Recordarme" no debe quedar rastro.
      if (remember) await AsyncStorage.setItem(REMEMBER_KEY, '1');
      else await AsyncStorage.multiRemove([REMEMBER_KEY, LAST_USER_NAME_KEY]);
      // El token FCM se envía en cada login para que las notificaciones lleguen a este usuario.
      await pushNotificationService.registerWithPrompt().catch(() => {});
      await offerBiometrics(user.id);
      navigation.getParent()?.dispatch(StackActions.replace('MainApp'));
    } catch (e: any) {
      setError(getFriendlyError(e, 'No se pudo iniciar sesión.'));
    } finally {
      setLoading(false);
    }
  };

  const createAccount = () =>
    Alert.alert('Crear cuenta', 'El registro desde la app estará disponible pronto. Pide a la clínica que te registre.');

  return (
    <View style={styles.root}>
      <AuthBackground />
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.logo}>
              <Logo />
            </View>

            <Text style={styles.title}>¡Bienvenido de nuevo! 👋</Text>
            <Text style={styles.subtitle}>Accede y recibe ayuda dental en minutos</Text>

            <View style={styles.form}>
              <AppInput
                label="Usuario / Carnet"
                icon={IconUsers}
                placeholder="Ingresa tu correo o Carnet"
                value={userName}
                onChangeText={setUserName}
                inputProps={{returnKeyType: 'next'}}
              />
              <View style={styles.gap} />
              <AppInput
                label="Contraseña / Celular"
                icon={IconLock}
                type="password"
                placeholder="Ingresa tu contraseña"
                value={userKey}
                onChangeText={setUserKey}
                inputProps={{onSubmitEditing: submit, returnKeyType: 'go'}}
              />
              {!!error && <Text style={styles.error}>{error}</Text>}
            </View>

            <View style={styles.remember}>
              <AppCheckbox label="Recordarme" checked={remember} onChange={setRemember} />
            </View>

            <AppButton label="Ingresar" icon={IconArrowRight} loading={loading} onPress={submit} />

            <View style={styles.chips}>
              <InfoChip icon={IconShieldCheck} text="Tus datos están protegidos" theme={theme} />
              <InfoChip icon={IconClock} text="Te tomará menos de 30 segundos" theme={theme} />
            </View>

            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>O continúa con</Text>
              <View style={styles.line} />
            </View>

            <Text style={styles.signup}>
              ¿No tienes cuenta?{' '}
              <Text style={styles.signupLink} onPress={createAccount} accessibilityRole="link">
                Crear una
              </Text>
            </Text>

            <View style={styles.card}>
              <View style={styles.cardText}>
                <View style={styles.cardIcon}>
                  <IconDental width={26} height={26} color={colors.primary} />
                </View>
                <Text style={styles.cardTitle}>Tu salud bucal es nuestra prioridad</Text>
                <Text style={styles.cardSub}>Profesionales verificados · Atención personalizada</Text>
              </View>
              <Image source={tooth} style={styles.cardImage} resizeMode="contain" />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: {flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, borderWidth: 1, padding: 12},
  text: {flex: 1, marginLeft: 10, fontFamily: fonts.semibold, fontSize: fontSizes.small, lineHeight: 17},
});

const createStyles = ({colors}: AppTheme) =>
  StyleSheet.create({
    root: {flex: 1, backgroundColor: colors.background},
    flex: {flex: 1},
    content: {paddingHorizontal: 22, paddingTop: 28, paddingBottom: 32},
    logo: {alignItems: 'center'},
    title: {
      marginTop: 40,
      textAlign: 'center',
      fontFamily: fonts.bold,
      fontSize: fontSizes.title,
      color: colors.text,
      includeFontPadding: false,
    },
    subtitle: {
      marginTop: 8,
      textAlign: 'center',
      fontFamily: fonts.regular,
      fontSize: fontSizes.subtitle,
      color: colors.textMuted,
      includeFontPadding: false,
    },
    form: {marginTop: 28},
    gap: {height: 18},
    error: {marginTop: 12, fontFamily: fonts.medium, fontSize: fontSizes.small, color: colors.danger},
    remember: {marginTop: 20, marginBottom: 22},
    chips: {flexDirection: 'row', gap: 12, marginTop: 22},
    divider: {flexDirection: 'row', alignItems: 'center', marginTop: 26},
    line: {flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border},
    dividerText: {
      marginHorizontal: 14,
      fontFamily: fonts.regular,
      fontSize: fontSizes.small,
      color: colors.textMuted,
    },
    signup: {
      marginTop: 22,
      textAlign: 'center',
      fontFamily: fonts.regular,
      fontSize: fontSizes.body,
      color: colors.textMuted,
    },
    signupLink: {fontFamily: fonts.semibold, color: colors.primary},
    card: {
      marginTop: 26,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: radius.lg,
      padding: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 2,
    },
    cardText: {flex: 1, paddingRight: 8},
    cardIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    cardTitle: {
      marginTop: 12,
      fontFamily: fonts.bold,
      fontSize: 17,
      lineHeight: 24,
      color: colors.text,
      includeFontPadding: false,
    },
    cardSub: {
      marginTop: 6,
      fontFamily: fonts.regular,
      fontSize: fontSizes.small,
      lineHeight: 18,
      color: colors.textMuted,
    },
    cardImage: {width: 84, height: 84},
  });
