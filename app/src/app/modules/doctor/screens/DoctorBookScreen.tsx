import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../../core/themes/typography';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {appointmentService, ymd} from '../../appointments/services/AppointmentService';
import {doctorPanelService, IPatientLite} from '../services/DoctorPanelService';
import ReminderCheck from '../components/ReminderCheck';
import {IconCheck, IconChevronLeft, IconChevronRight, IconUsers} from '../../../shared/icons';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WEEK = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Horarios cada 30 min entre las 08:00 y las 20:00 (último turno 19:30). */
const SLOTS = Array.from({length: 24}, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

const atTime = (day: Date, time: string) => {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
};
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export default function DoctorBookScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();

  const [step, setStep] = useState(1);
  const [doctorId, setDoctorId] = useState<number | null>(null);

  // Paso 1
  const [patients, setPatients] = useState<IPatientLite[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [search, setSearch] = useState('');
  const [patient, setPatient] = useState<IPatientLite | null>(null);

  // Paso 2
  const today = useMemo(() => startOfDay(new Date()), []);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [day, setDay] = useState<Date>(today);
  const [time, setTime] = useState<string | null>(null);
  const [booked, setBooked] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Paso 3
  const [motive, setMotive] = useState('');
  const [diagnostic, setDiagnostic] = useState('');
  const [observations, setObservations] = useState('');
  const [cost, setCost] = useState('');
  const [paid, setPaid] = useState(false);
  const [autoReminder, setAutoReminder] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    doctorPanelService.getProfile().then(p => setDoctorId(p.id)).catch(() => undefined);
  }, []);

  // Al volver de "Crear paciente" se refresca la lista y se elige al recién creado.
  const knownIds = React.useRef<Set<number> | null>(null);
  useFocusEffect(
    useCallback(() => {
      doctorPanelService
        .getPatients()
        .then(list => {
          setPatients(list);
          const known = knownIds.current;
          if (known) {
            const added = list.find(p => !known.has(p.id));
            if (added) setPatient(added);
          }
          knownIds.current = new Set(list.map(p => p.id));
        })
        .catch(() => setPatients([]))
        .finally(() => setLoadingPatients(false));
    }, []),
  );

  useEffect(() => {
    if (step !== 2 || doctorId == null) return;
    setLoadingSlots(true);
    setTime(null);
    appointmentService
      .getBookedHours(doctorId, day)
      .then(setBooked)
      .catch(() => setBooked([]))
      .finally(() => setLoadingSlots(false));
  }, [step, doctorId, day]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? patients.filter(p => `${p.firstName} ${p.lastName}`.toLowerCase().includes(q)) : patients;
  }, [patients, search]);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({length: 42}, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [month]);

  const goBack = () => (step > 1 ? setStep(step - 1) : navigation.goBack());

  const save = async () => {
    if (!patient || !time) return;
    if (!motive.trim()) {
      Alert.alert('Falta el motivo', 'Escribe el motivo de la consulta.', undefined, {variant: 'danger'});
      return;
    }
    const total = cost.trim() ? Number(cost.replace(',', '.')) : undefined;
    if (total !== undefined && Number.isNaN(total)) {
      Alert.alert('Costo no válido', 'Escribe solo números, por ejemplo 45.', undefined, {variant: 'danger'});
      return;
    }
    setSaving(true);
    try {
      await doctorPanelService.createAppointment({
        patientId: patient.id, date: day, time, motive, diagnostic, observations, totalCost: total, wasPaid: paid, autoReminder,
      });
      Alert.alert('Cita creada', 'La cita fue registrada y aceptada correctamente.', [
        {text: 'Aceptar', onPress: () => navigation.goBack()},
      ], {variant: 'success', cancelable: false});
    } catch (e) {
      Alert.alert('No se pudo guardar', getFriendlyError(e, 'Inténtalo con otro horario.'), undefined, {variant: 'danger'});
    } finally {
      setSaving(false);
    }
  };

  const input = [styles.input, {backgroundColor: colors.surface, borderColor: colors.border, color: colors.text}];

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, {backgroundColor: colors.background}]}>
      <View style={styles.top}>
        <Pressable onPress={goBack} hitSlop={12} style={styles.back}>
          <IconChevronLeft width={26} height={26} color={colors.text} />
        </Pressable>
        <View style={styles.topText}>
          <Text style={[styles.topTitle, {color: colors.text}]}>Agendar cita</Text>
          <Text style={[styles.topSub, {color: colors.textMuted}]}>Paso {step} de 3</Text>
        </View>
        <View style={styles.back} />
      </View>
      <View style={[styles.hair, {backgroundColor: colors.border}]} />

      <View style={styles.steps}>
        {[1, 2, 3].map((n, i) => (
          <React.Fragment key={n}>
            {i > 0 && <View style={[styles.line, {backgroundColor: n <= step ? colors.primary : colors.border}]} />}
            <View style={[styles.circle, {backgroundColor: n <= step ? colors.primary : colors.surfaceMuted}]}>
              {n < step ? (
                <IconCheck width={15} height={15} color={colors.onPrimary} />
              ) : (
                <Text style={[styles.circleText, {color: n <= step ? colors.onPrimary : colors.textMuted}]}>{n}</Text>
              )}
            </View>
          </React.Fragment>
        ))}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {step === 1 && (
            <>
              <Text style={[styles.h1, {color: colors.text}]}>Selecciona al paciente</Text>
              <Text style={[styles.sub, {color: colors.textMuted}]}>Busca por nombre y elige a quién registrarás la cita.</Text>
              <TextInput
                style={[...input, styles.search]}
                placeholder="Buscar paciente..."
                placeholderTextColor={colors.placeholder}
                value={search}
                onChangeText={setSearch}
              />
              <Pressable
                onPress={() => navigation.navigate('DoctorCreatePatient', {fromBooking: true})}
                style={[styles.row, {backgroundColor: colors.primarySoft, borderColor: colors.primary}]}>
                <View style={[styles.rowIcon, {backgroundColor: colors.primary}]}>
                  <Text style={[styles.plusIcon, {color: colors.onPrimary}]}>+</Text>
                </View>
                <Text style={[styles.rowName, styles.flex, {color: colors.primary}]}>Crear paciente nuevo</Text>
                <IconChevronRight width={18} height={18} color={colors.primary} />
              </Pressable>
              {loadingPatients ? (
                <ActivityIndicator color={colors.primary} style={styles.loader} />
              ) : filtered.length === 0 ? (
                <Text style={[styles.empty, {color: colors.textMuted}]}>No se encontraron pacientes.</Text>
              ) : (
                filtered.map(p => {
                  const active = patient?.id === p.id;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => setPatient(p)}
                      style={[styles.row, {backgroundColor: colors.surface, borderColor: active ? colors.primary : colors.border}]}>
                      <View style={[styles.rowIcon, {backgroundColor: colors.primarySoft}]}>
                        <IconUsers width={22} height={22} color={colors.primary} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={[styles.rowName, {color: colors.text}]} numberOfLines={1}>{`${p.firstName} ${p.lastName}`.trim()}</Text>
                        {!!p.phone && <Text style={[styles.rowPhone, {color: colors.textMuted}]}>{p.phone}</Text>}
                      </View>
                      <View style={[styles.radio, {borderColor: active ? colors.primary : colors.border}]}>
                        {active && <View style={[styles.radioDot, {backgroundColor: colors.primary}]} />}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </>
          )}

          {step === 2 && (
            <>
              <Text style={[styles.h1, {color: colors.text}]}>Fecha y hora</Text>
              <Text style={[styles.sub, {color: colors.textMuted}]}>Elige un horario libre entre las 08:00 y las 20:00.</Text>

              <View style={[styles.calendar, {backgroundColor: colors.surface, borderColor: colors.border}]}>
                <View style={styles.calHead}>
                  <Pressable
                    hitSlop={10}
                    disabled={month <= new Date(today.getFullYear(), today.getMonth(), 1)}
                    onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
                    <IconChevronLeft width={20} height={20} color={month <= new Date(today.getFullYear(), today.getMonth(), 1) ? colors.border : colors.primary} />
                  </Pressable>
                  <Text style={[styles.calTitle, {color: colors.text}]}>{MONTHS[month.getMonth()]} {month.getFullYear()}</Text>
                  <Pressable hitSlop={10} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
                    <IconChevronRight width={20} height={20} color={colors.primary} />
                  </Pressable>
                </View>
                <View style={styles.week}>
                  {WEEK.map(w => (
                    <Text key={w} style={[styles.weekText, {color: colors.textMuted}]}>{w}</Text>
                  ))}
                </View>
                <View style={styles.grid}>
                  {cells.map(d => {
                    const inMonth = d.getMonth() === month.getMonth();
                    const past = d < today;
                    const selected = d.getTime() === day.getTime();
                    return (
                      <Pressable
                        key={d.getTime()}
                        disabled={past || !inMonth}
                        onPress={() => setDay(d)}
                        style={styles.cell}>
                        <View style={[styles.dayCircle, selected && {backgroundColor: colors.primary}]}>
                          <Text
                            style={[
                              styles.dayText,
                              {color: selected ? colors.onPrimary : past || !inMonth ? colors.border : colors.text},
                            ]}>
                            {d.getDate()}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Text style={[styles.h2, {color: colors.text}]}>Horarios disponibles</Text>
              {loadingSlots ? (
                <ActivityIndicator color={colors.primary} style={styles.loader} />
              ) : (
                <View style={styles.slots}>
                  {SLOTS.map(t => {
                    const disabled = booked.includes(t) || atTime(day, t) <= new Date();
                    const active = t === time;
                    return (
                      <Pressable
                        key={t}
                        disabled={disabled}
                        onPress={() => setTime(t)}
                        style={[
                          styles.slot,
                          {backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border},
                          disabled && {backgroundColor: colors.surfaceMuted, borderColor: colors.surfaceMuted},
                        ]}>
                        <Text style={[styles.slotText, {color: active ? colors.onPrimary : disabled ? colors.placeholder : colors.text}]}>{t}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <Text style={[styles.h1, {color: colors.text}]}>Datos de la cita</Text>
              <Text style={[styles.sub, {color: colors.textMuted}]}>
                {`${patient?.firstName ?? ''} ${patient?.lastName ?? ''}`.trim()} · {ymd(day)} · {time}
              </Text>

              <Text style={[styles.label, {color: colors.text}]}>Motivo *</Text>
              <TextInput style={input} placeholder="Motivo de la consulta" placeholderTextColor={colors.placeholder} value={motive} onChangeText={setMotive} />
              <Text style={[styles.label, {color: colors.text}]}>Diagnóstico</Text>
              <TextInput style={input} placeholder="Diagnóstico inicial" placeholderTextColor={colors.placeholder} value={diagnostic} onChangeText={setDiagnostic} />
              <Text style={[styles.label, {color: colors.text}]}>Observaciones</Text>
              <TextInput
                style={[...input, styles.area]}
                placeholder="Observaciones"
                placeholderTextColor={colors.placeholder}
                value={observations}
                onChangeText={setObservations}
                multiline
                textAlignVertical="top"
              />
              <Text style={[styles.label, {color: colors.text}]}>Costo total</Text>
              <TextInput style={input} placeholder="0.00" placeholderTextColor={colors.placeholder} value={cost} onChangeText={setCost} keyboardType="decimal-pad" />

              <View style={[styles.paidRow, {backgroundColor: colors.surface, borderColor: colors.border}]}>
                <View style={styles.flex}>
                  <Text style={[styles.paidTitle, {color: colors.text}]}>Cita pagada</Text>
                  <Text style={[styles.paidSub, {color: colors.textMuted}]}>Marca si el pago ya fue realizado.</Text>
                </View>
                <Switch value={paid} onValueChange={setPaid} trackColor={{true: colors.primary, false: colors.border}} thumbColor="#fff" />
              </View>

              <View style={styles.reminder}>
                <ReminderCheck checked={autoReminder} onChange={setAutoReminder} />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.footer, {backgroundColor: colors.background, borderTopColor: colors.border}]}>
        {step === 1 ? (
          <Pressable
            disabled={!patient}
            onPress={() => setStep(2)}
            style={[styles.primary, styles.full, {backgroundColor: colors.primary, opacity: patient ? 1 : 0.5}]}>
            <Text style={[styles.primaryText, {color: colors.onPrimary}]}>Continuar</Text>
          </Pressable>
        ) : (
          <>
            <Pressable onPress={() => setStep(step - 1)} style={[styles.secondary, {backgroundColor: colors.surface, borderColor: colors.border}]}>
              <Text style={[styles.secondaryText, {color: colors.text}]}>Anterior</Text>
            </Pressable>
            {step === 2 ? (
              <Pressable
                disabled={!time}
                onPress={() => setStep(3)}
                style={[styles.primary, {backgroundColor: colors.primary, opacity: time ? 1 : 0.5}]}>
                <Text style={[styles.primaryText, {color: colors.onPrimary}]}>Continuar</Text>
              </Pressable>
            ) : (
              <Pressable
                disabled={saving}
                onPress={save}
                style={[styles.primary, {backgroundColor: colors.primary, opacity: saving ? 0.7 : 1}]}>
                {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.primaryText, {color: colors.onPrimary}]}>Guardar cita</Text>}
              </Pressable>
            )}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10},
  back: {width: 40, height: 40, justifyContent: 'center', alignItems: 'center'},
  topText: {flex: 1, alignItems: 'center'},
  topTitle: {fontFamily: fonts.bold, fontSize: 17},
  topSub: {fontFamily: fonts.regular, fontSize: 11},
  hair: {height: StyleSheet.hairlineWidth},
  steps: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 26, paddingVertical: 16},
  line: {flex: 1, height: 2},
  circle: {width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},
  circleText: {fontFamily: fonts.bold, fontSize: 12},
  content: {paddingHorizontal: 20, paddingBottom: 24},
  h1: {fontFamily: fonts.bold, fontSize: 22, marginTop: 4},
  h2: {fontFamily: fonts.bold, fontSize: 15, marginTop: 22, marginBottom: 12},
  sub: {fontFamily: fonts.regular, fontSize: 13, marginTop: 6, marginBottom: 16},
  input: {height: 50, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: fontSizes.body},
  search: {marginBottom: 12},
  area: {height: 96, paddingTop: 12},
  label: {fontFamily: fonts.semibold, fontSize: 13, marginTop: 16, marginBottom: 8},
  loader: {marginVertical: 28},
  empty: {textAlign: 'center', marginTop: 30, fontFamily: fonts.regular},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.md, borderWidth: 1, padding: 12, marginBottom: 10},
  plusIcon: {fontFamily: fonts.bold, fontSize: 24, lineHeight: 28},
  rowIcon: {width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  rowName: {fontFamily: fonts.semibold, fontSize: 14},
  rowPhone: {fontFamily: fonts.regular, fontSize: 11, marginTop: 2},
  radio: {width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center'},
  radioDot: {width: 12, height: 12, borderRadius: 6},
  calendar: {borderRadius: radius.lg, borderWidth: 1, padding: 12},
  calHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6, marginBottom: 12},
  calTitle: {fontFamily: fonts.medium, fontSize: 14},
  week: {flexDirection: 'row'},
  weekText: {flex: 1, textAlign: 'center', fontFamily: fonts.regular, fontSize: 11, marginBottom: 6},
  grid: {flexDirection: 'row', flexWrap: 'wrap'},
  cell: {width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4},
  dayCircle: {width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center'},
  dayText: {fontFamily: fonts.medium, fontSize: 14},
  slots: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  slot: {width: '22.5%', height: 44, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  slotText: {fontFamily: fonts.medium, fontSize: 13},
  paidRow: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, borderWidth: 1, padding: 14, marginTop: 16},
  reminder: {marginTop: 16},
  paidTitle: {fontFamily: fonts.semibold, fontSize: 14},
  paidSub: {fontFamily: fonts.regular, fontSize: 11, marginTop: 2},
  footer: {flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, borderTopWidth: StyleSheet.hairlineWidth},
  full: {flex: 1},
  primary: {flex: 1, height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center'},
  primaryText: {fontFamily: fonts.semibold, fontSize: 15},
  secondary: {flex: 1, height: 50, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  secondaryText: {fontFamily: fonts.semibold, fontSize: 15},
});
