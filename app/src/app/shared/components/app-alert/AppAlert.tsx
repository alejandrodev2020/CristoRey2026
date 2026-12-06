import React, {useEffect, useState} from 'react';
import {AlertButton, AlertOptions, BackHandler, Modal, Pressable, StatusBar, StyleSheet, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {SvgProps} from 'react-native-svg';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts} from '../../../core/themes/typography';
import {IconBell, IconCheck, IconFingerprint, IconX} from '../../icons';

export type AlertVariant = 'success' | 'danger' | 'warning' | 'info' | 'biometric' | 'notification';
export type AppAlertOptions = AlertOptions & {variant?: AlertVariant};

type AlertRequest = {title: string; message?: string; buttons: AlertButton[]; options?: AppAlertOptions};

let showListener: ((request: AlertRequest) => void) | null = null;
const pendingRequests: AlertRequest[] = [];

const inferVariant = (title: string): AlertVariant => {
  const t = title.toLocaleLowerCase('es');
  if (/no se pudo|inválid|invalid|error|desactivad|bloquead/.test(t)) return 'danger';
  if (/correct|agendad|enviad|activad|éxito|exito/.test(t)) return 'success';
  if (/atención|atencion|sesión finalizada|sesion finalizada/.test(t)) return 'warning';
  return 'info';
};

/** Reemplazo de Alert de react-native con el estilo de TakySoft. Se usa igual: Alert.alert(título, mensaje, botones). */
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AppAlertOptions) {
    const request = {title, message, buttons: buttons?.length ? buttons : [{text: 'OK'}], options};
    if (showListener) showListener(request);
    else pendingRequests.push(request);
  },
};

export default function AppAlertProvider() {
  const {colors, mode} = useTheme();
  const [request, setRequest] = useState<AlertRequest | null>(null);

  useEffect(() => {
    showListener = next => setRequest(current => {
      if (current) {
        pendingRequests.push(next);
        return current;
      }
      return next;
    });
    if (pendingRequests.length) setRequest(pendingRequests.shift() ?? null);
    return () => {
      showListener = null;
    };
  }, []);

  const dismiss = () => {
    if (!request || request.options?.cancelable === false) return true;
    const cancel = request.buttons.find(b => b.style === 'cancel');
    setRequest(null);
    cancel?.onPress?.();
    request.options?.onDismiss?.();
    return true;
  };

  useEffect(() => {
    if (!request) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', dismiss);
    return () => sub.remove();
  });

  if (!request) return null;

  const close = (button: AlertButton) => {
    setRequest(null);
    button.onPress?.();
    const next = pendingRequests.shift();
    if (next) setTimeout(() => setRequest(next), 180);
  };

  const variant = request.options?.variant ?? inferVariant(request.title);
  const signal = {
    success: colors.success,
    danger: colors.danger,
    warning: '#F59E0B',
    info: colors.primary,
    biometric: colors.primary,
    notification: colors.primary,
  }[variant];
  const Icon: React.FC<SvgProps> | null = {
    success: IconCheck,
    danger: IconX,
    biometric: IconFingerprint,
    notification: IconBell,
    warning: null,
    info: null,
  }[variant];
  const dark = mode === 'dark';
  const gradient: [string, string, string] = dark ? ['#07102A', '#0E2457', '#1D4ED8'] : ['#0B2A6F', '#1D4ED8', '#3B82F6'];

  return (
    <Modal animationType="fade" transparent statusBarTranslucent visible onRequestClose={dismiss}>
      <StatusBar backgroundColor="rgba(3, 12, 31, 0.72)" barStyle="light-content" translucent />
      <View style={styles.overlay}>
        <LinearGradient colors={gradient} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={styles.card}>
          <View style={[styles.circleTop, {borderColor: `${colors.accent}45`}]} />
          <View style={[styles.circleBottom, {borderColor: `${colors.accent}38`}]} />
          <View style={[styles.haloOuter, {backgroundColor: `${signal}30`}]}>
            <View style={[styles.haloInner, {borderColor: signal}]}>
              {Icon ? (
                <Icon width={36} height={36} color={signal} />
              ) : (
                <Text style={[styles.signalText, {color: signal}]}>{variant === 'warning' ? '!' : 'i'}</Text>
              )}
            </View>
          </View>
          <Text style={styles.title}>{request.title}</Text>
          {request.message ? <Text style={styles.message}>{request.message}</Text> : null}
          <View style={styles.actions}>
            {request.buttons.map((button, index) => {
              const primary = button.style !== 'cancel' && index === request.buttons.length - 1;
              return (
                <Pressable
                  key={`${button.text || 'OK'}-${index}`}
                  onPress={() => close(button)}
                  style={({pressed}) => [
                    styles.button,
                    primary ? styles.primaryButton : styles.secondaryButton,
                    button.style === 'destructive' && {backgroundColor: colors.danger, borderColor: colors.danger},
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[
                      styles.buttonText,
                      primary && button.style !== 'destructive' ? {color: '#113982'} : {color: '#FFFFFF'},
                    ]}>
                    {button.text || 'OK'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {flex: 1, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(3, 12, 31, 0.72)'},
  card: {width: '100%', maxWidth: 390, minHeight: 300, paddingHorizontal: 24, paddingTop: 30, paddingBottom: 22, borderRadius: 30, alignItems: 'center', overflow: 'hidden', elevation: 18, shadowColor: '#000000', shadowOffset: {width: 0, height: 14}, shadowOpacity: 0.35, shadowRadius: 22},
  circleTop: {position: 'absolute', top: -100, right: -80, width: 230, height: 230, borderRadius: 115, borderWidth: 1, backgroundColor: '#FFFFFF0A'},
  circleBottom: {position: 'absolute', bottom: -115, left: -90, width: 250, height: 250, borderRadius: 125, borderWidth: 1, backgroundColor: '#FFFFFF0A'},
  haloOuter: {width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center'},
  haloInner: {width: 68, height: 68, borderRadius: 34, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', elevation: 7},
  signalText: {fontSize: 38, lineHeight: 43, fontWeight: '900'},
  title: {marginTop: 18, fontSize: 24, lineHeight: 30, fontWeight: '900', textAlign: 'center', color: '#FFFFFF', fontFamily: fonts.bold},
  message: {maxWidth: 310, marginTop: 9, fontSize: 15, lineHeight: 22, textAlign: 'center', color: 'rgba(255,255,255,0.9)'},
  actions: {width: '100%', marginTop: 24, flexDirection: 'row', justifyContent: 'center', gap: 10},
  button: {minWidth: 106, minHeight: 48, paddingHorizontal: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center'},
  primaryButton: {backgroundColor: '#FFFFFF'},
  secondaryButton: {borderWidth: 1, borderColor: '#FFFFFF66', backgroundColor: '#FFFFFF18'},
  buttonText: {fontSize: 14, fontWeight: '800'},
  pressed: {transform: [{scale: 0.97}], opacity: 0.86},
});
