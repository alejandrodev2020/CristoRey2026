import React, {useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import ReminderCheck from './ReminderCheck';
import ReminderChannelSheet from './ReminderChannelSheet';
import {APPT_STATUS, boTime, doctorPanelService, IDoctorAppointment} from '../services/DoctorPanelService';

type Props = {item: IDoctorAppointment; showDate?: string; onChanged: () => void};

/** Tarjeta de cita del doctor: aceptar / rechazar si está pendiente y enviar recordatorio al paciente. */
export default function AppointmentCard({item, showDate, onChanged}: Props) {
  const {colors} = useTheme();
  const [busy, setBusy] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const [autoReminder, setAutoReminder] = useState(true);
  const name = item.patient ? `${item.patient.firstName} ${item.patient.lastName}` : 'Paciente';
  const color = item.statusId === 3 ? colors.danger : item.statusId === 2 ? colors.success : colors.primary;

  const run = async (action: () => Promise<unknown>, okTitle?: string, okMessage?: string) => {
    setBusy(true);
    try {
      await action();
      if (okTitle) Alert.alert(okTitle, okMessage, undefined, {variant: 'success'});
      onChanged();
    } catch (error) {
      Alert.alert('No se pudo completar', getFriendlyError(error), undefined, {variant: 'danger'});
    } finally {
      setBusy(false);
    }
  };

  const confirmReject = () =>
    Alert.alert('Rechazar cita', `¿Rechazar la cita de ${name}? Se le avisará al paciente.`, [
      {text: 'Volver', style: 'cancel'},
      {text: 'Rechazar', style: 'destructive', onPress: () => run(() => doctorPanelService.reject(item.id))},
    ]);

  const remind = () =>
    run(() => doctorPanelService.sendReminder(item.id), 'Recordatorio enviado', `${name} recibirá la notificación en su teléfono.`);

  return (
    <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
      <View style={styles.row}>
        <View style={[styles.time, {backgroundColor: colors.primarySoft}]}>
          <Text style={[styles.timeText, {color: colors.primary}]}>{boTime(item.dateQuery)}</Text>
        </View>
        <View style={styles.body}>
          <Text style={[styles.name, {color: colors.text}]} numberOfLines={1}>
            {name}
          </Text>
          {!!item.motive && (
            <Text style={[styles.motive, {color: colors.textMuted}]} numberOfLines={1}>
              {item.motive}
            </Text>
          )}
          {!!showDate && <Text style={[styles.motive, {color: colors.textMuted}]}>{showDate}</Text>}
        </View>
        <Text style={[styles.status, {color}]}>{APPT_STATUS[item.statusId] ?? ''}</Text>
      </View>

      {item.statusId === 1 && (
        <View style={styles.reminder}>
          <ReminderCheck checked={autoReminder} onChange={setAutoReminder} />
        </View>
      )}

      {item.statusId !== 3 && (
        <View style={styles.actions}>
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              {item.statusId === 1 && (
                <>
                  <Pressable onPress={confirmReject} style={[styles.btn, {borderColor: colors.danger}]}>
                    <Text style={[styles.btnText, {color: colors.danger}]}>Rechazar</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => run(() => doctorPanelService.accept(item.id, autoReminder))}
                    style={[styles.btn, {borderColor: colors.success}]}>
                    <Text style={[styles.btnText, {color: colors.success}]}>Aceptar</Text>
                  </Pressable>
                </>
              )}
              <Pressable onPress={() => setChannelOpen(true)} style={[styles.btn, styles.btnFill, {backgroundColor: colors.primary, borderColor: colors.primary}]}>
                <Text style={[styles.btnText, {color: colors.onPrimary}]}>Recordar</Text>
              </Pressable>
            </>
          )}
        </View>
      )}
      <ReminderChannelSheet visible={channelOpen} appointment={item} patientName={name} onClose={() => setChannelOpen(false)} onApp={remind} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {borderRadius: radius.lg, padding: 14, marginBottom: 12, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  row: {flexDirection: 'row', alignItems: 'center'},
  time: {borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 8, marginRight: 12},
  timeText: {fontFamily: fonts.bold, fontSize: 14},
  body: {flex: 1},
  name: {fontFamily: fonts.semibold, fontSize: 14},
  motive: {fontFamily: fonts.regular, fontSize: 12, marginTop: 1},
  status: {fontFamily: fonts.semibold, fontSize: 11, marginLeft: 8},
  reminder: {marginTop: 12},
  actions: {flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 12, gap: 8, minHeight: 34},
  btn: {borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7},
  btnFill: {},
  btnText: {fontFamily: fonts.semibold, fontSize: 12},
});
