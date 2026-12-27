import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {APPT_STATUS, doctorPanelService, IDoctorAppointment, IToothRecord} from '../services/DoctorPanelService';
import {IconChevronLeft} from '../../../shared/icons';
import Odontogram, {conditionOf} from '../components/Odontogram';
import ToothSheet from '../components/ToothSheet';
import PatientPhotos from '../components/PatientPhotos';
import ReminderCheck from '../components/ReminderCheck';
import ReminderChannelSheet from '../components/ReminderChannelSheet';

const TZ = 'America/La_Paz';

const when = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString('es-BO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ});
  const time = d.toLocaleTimeString('es-BO', {hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ}).replace(/\s?([ap])\.?\s?m\.?/i, ' $1. m.');
  return `${date} - ${time}`;
};

export default function DoctorAppointmentScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const initial = useRoute<any>().params.appointment as IDoctorAppointment;
  const [item, setItem] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const [autoReminder, setAutoReminder] = useState(true);

  // Dientes de la cita: opcional. `teeth` es el borrador; `dirty` marca cambios sin guardar.
  const [teeth, setTeeth] = useState<IToothRecord[]>([]);
  const [dirty, setDirty] = useState(false);
  const [savingTeeth, setSavingTeeth] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const editable = item.statusId !== 3;

  // Ficha editable: motivo, diagnóstico, comentarios, costo y pago.
  const [motive, setMotive] = useState(initial.motive ?? '');
  const [diagnostic, setDiagnostic] = useState(initial.diagnostic ?? '');
  const [observations, setObservations] = useState(initial.observations ?? '');
  const [cost, setCost] = useState(initial.totalCost != null ? String(initial.totalCost) : '');
  const [paid, setPaid] = useState(!!initial.wasPaid);
  const [savingFicha, setSavingFicha] = useState(false);

  const saveFicha = async () => {
    setSavingFicha(true);
    try {
      const n = cost.trim() === '' ? null : Number(cost.replace(',', '.'));
      await doctorPanelService.updateFicha(item.id, {
        motive,
        diagnostic,
        observations,
        totalCost: n != null && Number.isFinite(n) ? n : null,
        wasPaid: paid,
      });
      setItem({...item, motive, diagnostic, observations, totalCost: n, wasPaid: paid});
      Alert.alert('Ficha guardada', 'Los cambios y comentarios quedaron registrados.', undefined, {variant: 'success'});
    } catch (e) {
      Alert.alert('No se pudo guardar', getFriendlyError(e), undefined, {variant: 'danger'});
    } finally {
      setSavingFicha(false);
    }
  };

  useEffect(() => {
    doctorPanelService.getAppointmentTeeth(initial.id).then(setTeeth).catch(() => setTeeth([]));
  }, [initial.id]);

  const states = useMemo(() => Object.fromEntries(teeth.map(t => [t.toothCode, t.conditionId])), [teeth]);

  const upsertTooth = (record: IToothRecord) => {
    setTeeth(prev => [...prev.filter(t => t.toothCode !== record.toothCode), record].sort((a, b) => a.toothCode - b.toothCode));
    setDirty(true);
    setEditing(null);
  };

  const removeTooth = (code: number) => {
    setTeeth(prev => prev.filter(t => t.toothCode !== code));
    setDirty(true);
    setEditing(null);
  };

  const saveTeeth = async () => {
    setSavingTeeth(true);
    try {
      await doctorPanelService.saveAppointmentTeeth(item.id, teeth);
      setDirty(false);
      Alert.alert('Dientes guardados', 'Quedaron registrados en el historial del paciente.', undefined, {variant: 'success'});
    } catch (e) {
      Alert.alert('No se pudo guardar', getFriendlyError(e), undefined, {variant: 'danger'});
    } finally {
      setSavingTeeth(false);
    }
  };

  const name = item.patient ? `${item.patient.firstName} ${item.patient.lastName}`.trim() : 'Paciente';
  const tint = item.statusId === 3 ? colors.danger : item.statusId === 2 ? '#16A36A' : '#F97316';

  const run = async (action: () => Promise<unknown>, next: number | null, okTitle?: string, okMessage?: string) => {
    setBusy(true);
    try {
      await action();
      if (next) setItem({...item, statusId: next});
      if (okTitle) Alert.alert(okTitle, okMessage, undefined, {variant: 'success'});
    } catch (e) {
      Alert.alert('No se pudo completar', getFriendlyError(e), undefined, {variant: 'danger'});
    } finally {
      setBusy(false);
    }
  };

  const confirmReject = () =>
    Alert.alert('Rechazar cita', `¿Rechazar la cita de ${name}? Se le avisará al paciente.`, [
      {text: 'Volver', style: 'cancel'},
      {text: 'Rechazar', style: 'destructive', onPress: () => run(() => doctorPanelService.reject(item.id), 3)},
    ]);

  const card = (label: string, children: React.ReactNode) => (
    <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
      <Text style={[styles.label, {color: colors.textMuted}]}>{label}</Text>
      {children}
    </View>
  );

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <View style={styles.top}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.back} accessibilityLabel="Volver">
            <IconChevronLeft width={24} height={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, {color: colors.text}]}>Detalle de cita</Text>
          <View style={styles.back} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
            <View style={[styles.badge, {backgroundColor: tint + '22'}]}>
              <Text style={[styles.badgeText, {color: tint}]}>{(APPT_STATUS[item.statusId] ?? '').toUpperCase()}</Text>
            </View>
            <Text style={[styles.when, {color: colors.textMuted}]}>{when(item.dateQuery)}</Text>
          </View>

          {card(
            'PACIENTE',
            <>
              <Text style={[styles.name, {color: colors.text}]}>{name}</Text>
              {!!item.patient?.phone && <Text style={[styles.phone, {color: colors.textMuted}]}>📞 {item.patient.phone}</Text>}
            </>,
          )}

          {card(
            'FICHA Y COMENTARIOS',
            <View style={styles.teethBody}>
              <TextInput
                value={motive}
                onChangeText={setMotive}
                editable={editable}
                placeholder="Motivo"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, {color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceMuted}]}
              />
              <TextInput
                value={diagnostic}
                onChangeText={setDiagnostic}
                editable={editable}
                placeholder="Diagnóstico"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, {color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceMuted}]}
              />
              <TextInput
                value={observations}
                onChangeText={setObservations}
                editable={editable}
                multiline
                placeholder="Comentarios y observaciones"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, styles.area, {color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceMuted}]}
              />
              <View style={styles.costRow}>
                <TextInput
                  value={cost}
                  onChangeText={setCost}
                  editable={editable}
                  keyboardType="decimal-pad"
                  placeholder="Costo Bs."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.costInput, {color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceMuted}]}
                />
                <Text style={[styles.toothInfo, {color: colors.text, flex: 0}]}>Pagado</Text>
                <Switch value={paid} onValueChange={setPaid} disabled={!editable} />
              </View>
              {editable && (
                <Pressable onPress={saveFicha} disabled={savingFicha} style={[styles.saveTeeth, {backgroundColor: colors.primary}]}>
                  {savingFicha ? (
                    <ActivityIndicator color={colors.onPrimary} />
                  ) : (
                    <Text style={[styles.btnText, {color: colors.onPrimary}]}>Guardar ficha</Text>
                  )}
                </Pressable>
              )}
            </View>,
          )}

          {!!item.patientId &&
            card('FOTOS DE LA CITA (OPCIONAL)', <PatientPhotos patientId={item.patientId} clinicalHistoryId={item.id} editable={editable} />)}

          {card(
            'DIENTES TRATADOS (OPCIONAL)',
            <View style={styles.teethBody}>
              <Odontogram states={states} selected={editing} onSelect={editable ? setEditing : undefined} />
              {teeth.length === 0 ? (
                <Text style={[styles.hint, {color: colors.textMuted}]}>
                  {editable ? 'Toca una pieza para registrar lo que se hizo en esta cita.' : 'Esta cita no registró dientes.'}
                </Text>
              ) : (
                teeth.map(t => (
                  <Pressable key={t.toothCode} disabled={!editable} onPress={() => setEditing(t.toothCode)} style={styles.toothRow}>
                    <Text style={[styles.toothCode, {color: colors.text}]}>{t.toothCode}</Text>
                    <Text style={[styles.toothInfo, {color: colors.textMuted}]} numberOfLines={1}>
                      {[conditionOf(t.conditionId)?.label, t.procedure, t.surface].filter(Boolean).join(' · ')}
                    </Text>
                  </Pressable>
                ))
              )}
              {dirty && (
                <Pressable
                  onPress={saveTeeth}
                  disabled={savingTeeth}
                  style={[styles.saveTeeth, {backgroundColor: colors.primary}]}>
                  {savingTeeth ? (
                    <ActivityIndicator color={colors.onPrimary} />
                  ) : (
                    <Text style={[styles.btnText, {color: colors.onPrimary}]}>Guardar dientes</Text>
                  )}
                </Pressable>
              )}
              {!!item.patientId && (
                <Pressable onPress={() => navigation.navigate('DoctorPatientTeeth', {patientId: item.patientId, name})}>
                  <Text style={[styles.link, {color: colors.primary}]}>Ver historial dental del paciente</Text>
                </Pressable>
              )}
            </View>,
          )}

          {item.statusId === 1 && <ReminderCheck checked={autoReminder} onChange={setAutoReminder} />}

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
                      <Pressable onPress={() => run(() => doctorPanelService.accept(item.id, autoReminder), 2)} style={[styles.btn, {borderColor: '#16A36A'}]}>
                        <Text style={[styles.btnText, {color: '#16A36A'}]}>Aceptar</Text>
                      </Pressable>
                    </>
                  )}
                  <Pressable
                    onPress={() => setChannelOpen(true)}
                    style={[styles.btn, {backgroundColor: colors.primary, borderColor: colors.primary}]}>
                    <Text style={[styles.btnText, {color: colors.onPrimary}]}>Recordar</Text>
                  </Pressable>
                </>
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      <ReminderChannelSheet
        visible={channelOpen}
        appointment={item}
        patientName={name}
        onClose={() => setChannelOpen(false)}
        onApp={() => run(() => doctorPanelService.sendReminder(item.id), null, 'Recordatorio enviado', `${name} recibirá la notificación en su teléfono.`)}
      />

      <ToothSheet
        toothCode={editing}
        initial={teeth.find(t => t.toothCode === editing)}
        onSave={upsertTooth}
        onRemove={removeTooth}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10},
  back: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 18},
  content: {padding: 16, gap: 12},
  card: {borderRadius: radius.lg, padding: 16, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  badge: {alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6},
  badgeText: {fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8},
  when: {fontFamily: fonts.regular, fontSize: 13, marginTop: 10},
  label: {fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 0.8},
  name: {fontFamily: fonts.bold, fontSize: 16, marginTop: 8},
  phone: {fontFamily: fonts.regular, fontSize: 13, marginTop: 6},
  value: {fontFamily: fonts.regular, fontSize: 14, marginTop: 8},
  cost: {fontFamily: fonts.bold, fontSize: 16, marginTop: 8},
  actions: {flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 4, minHeight: 40},
  btn: {borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 8},
  btnText: {fontFamily: fonts.semibold, fontSize: 12},
  teethBody: {marginTop: 12, gap: 10},
  hint: {fontFamily: fonts.regular, fontSize: 12, textAlign: 'center'},
  toothRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  toothCode: {fontFamily: fonts.bold, fontSize: 13, width: 28},
  toothInfo: {fontFamily: fonts.regular, fontSize: 13, flex: 1},
  saveTeeth: {borderRadius: radius.pill, height: 42, alignItems: 'center', justifyContent: 'center'},
  input: {borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 14},
  area: {minHeight: 90, textAlignVertical: 'top'},
  costRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  costInput: {flex: 1},
  link: {fontFamily: fonts.semibold, fontSize: 12, textAlign: 'center', marginTop: 2},
});
