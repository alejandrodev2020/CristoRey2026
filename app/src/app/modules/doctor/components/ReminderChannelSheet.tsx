import React from 'react';
import {Linking, Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {IconBell, IconBrandWhatsapp} from '../../../shared/icons';
import {IDoctorAppointment} from '../services/DoctorPanelService';

const TZ = 'America/La_Paz';
const WA_GREEN = '#25D366';

/** Número boliviano a formato internacional sin "+": 7XXXXXXX → 5917XXXXXXX. */
const waNumber = (raw?: string) => {
  let d = (raw ?? '').replace(/\D/g, '').replace(/^00/, '');
  if (!d) return '';
  if (d.startsWith('591') && d.length >= 11) return d;
  d = d.replace(/^0+/, '');
  return d.length <= 8 ? `591${d}` : d;
};

export const whatsappReminderText = (a: IDoctorAppointment) => {
  const d = new Date(a.dateQuery);
  const day = d.toLocaleDateString('es-BO', {weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ});
  const time = d.toLocaleTimeString('es-BO', {hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ}).replace(/\s?([ap])\.?\s?m\.?/i, ' $1. m.');
  const first = a.patient?.firstName?.trim() ?? '';
  return `Hola${first ? ` ${first}` : ''} 👋, te recordamos que tienes una cita agendada el ${day} a las ${time}${a.motive ? ` (${a.motive})` : ''}. ¡Te esperamos! Si no puedes asistir, avísanos por favor.`;
};

/** Abre WhatsApp con el chat del paciente y el recordatorio ya escrito; solo falta pulsar enviar. */
export const openWhatsappReminder = async (a: IDoctorAppointment) => {
  const phone = waNumber(a.patient?.phone);
  if (!phone) {
    Alert.alert('Sin celular', 'Este paciente no tiene un número de celular registrado.', undefined, {variant: 'danger'});
    return;
  }
  try {
    await Linking.openURL(`https://wa.me/${phone}?text=${encodeURIComponent(whatsappReminderText(a))}`);
  } catch {
    Alert.alert('No se pudo abrir WhatsApp', 'Verifica que WhatsApp esté instalado en este teléfono.', undefined, {variant: 'danger'});
  }
};

interface Props {
  visible: boolean;
  appointment: IDoctorAppointment;
  patientName: string;
  onClose: () => void;
  /** Recordatorio por notificación dentro de la app. */
  onApp: () => void;
}

/** Selector de canal para recordar una cita: notificación de la app o WhatsApp. */
export default function ReminderChannelSheet({visible, appointment, patientName, onClose, onApp}: Props) {
  const {colors} = useTheme();

  const option = (icon: React.ReactNode, tint: string, title: string, sub: string, onPress: () => void) => (
    <Pressable
      onPress={() => {
        onClose();
        onPress();
      }}
      style={({pressed}) => [styles.option, {backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1}]}>
      <View style={[styles.iconBox, {backgroundColor: tint + '22'}]}>{icon}</View>
      <View style={styles.flex}>
        <Text style={[styles.optTitle, {color: colors.text}]}>{title}</Text>
        <Text style={[styles.optSub, {color: colors.textMuted}]}>{sub}</Text>
      </View>
    </Pressable>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, {backgroundColor: colors.background}]} onPress={() => {}}>
          <View style={[styles.grab, {backgroundColor: colors.border}]} />
          <Text style={[styles.title, {color: colors.text}]}>Recordar cita</Text>
          <Text style={[styles.sub, {color: colors.textMuted}]}>¿Por dónde quieres avisar a {patientName}?</Text>
          {option(<IconBell width={24} height={24} color={colors.primary} />, colors.primary, 'Notificación de la app', 'Le llega al teléfono del paciente', onApp)}
          {option(
            <IconBrandWhatsapp width={26} height={26} color={WA_GREEN} />,
            WA_GREEN,
            'WhatsApp',
            appointment.patient?.phone ? `Mensaje listo para ${appointment.patient.phone}` : 'Mensaje listo para enviar',
            () => openWhatsappReminder(appointment),
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end'},
  sheet: {borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 28},
  grab: {alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 16},
  title: {fontFamily: fonts.bold, fontSize: 18},
  sub: {fontFamily: fonts.regular, fontSize: 13, marginTop: 4, marginBottom: 16},
  option: {flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.md, borderWidth: 1, marginBottom: 10},
  iconBox: {width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center'},
  optTitle: {fontFamily: fonts.semibold, fontSize: 15},
  optSub: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
});
