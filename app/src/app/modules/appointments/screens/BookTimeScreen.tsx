import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import WizardHeader from '../components/WizardHeader';
import DoctorCard from '../components/DoctorCard';
import {appointmentService} from '../services/AppointmentService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {IconArrowRight, IconClock} from '../../../shared/icons';

/** Horarios por defecto cuando el doctor no tiene horario cargado en el panel. */
const SLOTS = ['08:00', '09:00', '10:00', '11:00', '12:00', '15:00', '16:30', '17:30', '18:30'];
const DAYS_AHEAD = 14;
const WEEK = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** Turnos de una hora entre "desde" y "hasta" del doctor (HH:mm). */
const slotsFor = (start?: string | null, end?: string | null): string[] => {
  if (!start || !end) return SLOTS;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if ([sh, sm, eh, em].some(n => Number.isNaN(n))) return SLOTS;
  const out: string[] = [];
  for (let m = sh * 60 + sm; m + 60 <= eh * 60 + em; m += 60) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return out.length ? out : SLOTS;
};

const at = (day: Date, time: string) => {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
};

export default function BookTimeScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  // Sin síntoma cuando se llega desde la tarjeta del doctor en el inicio.
  const {symptom, doctor} = useRoute<any>().params;

  const days = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({length: DAYS_AHEAD}, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return d;
    });
  }, []);

  const [day, setDay] = useState(days[0]);
  const [time, setTime] = useState<string>();
  const [booked, setBooked] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    setTime(undefined);
    appointmentService
      .getBookedHours(doctor.id, day)
      .then(setBooked)
      .catch(() => setBooked([]))
      .finally(() => setLoading(false));
  }, [doctor.id, day]);

  const slots = slotsFor(doctor.scheduleStart, doctor.scheduleEnd).filter(t => at(day, t) > new Date());

  const dayLabel = (d: Date, i: number) => (i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : WEEK[d.getDay()]);

  const confirm = async () => {
    if (!time) return;
    setSaving(true);
    try {
      await appointmentService.create({doctorId: doctor.id, optionId: symptom?.id, date: day, time});
      navigation.replace('BookConfirm', {symptom, doctor, date: day.toISOString(), time});
    } catch (e: any) {
      Alert.alert('No se pudo agendar', getFriendlyError(e, 'Inténtalo con otro horario.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, {backgroundColor: colors.background}]}>
      <WizardHeader step={3} direct={!symptom} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={[styles.title, {color: colors.text}]}>Elige tu horario</Text>
        <Text style={[styles.sub, {color: colors.textMuted}]}>Selecciona el día y la hora que mejor te convenga</Text>
        <View style={styles.block}>
          <DoctorCard doctor={doctor} />
        </View>

        <Text style={[styles.section, {color: colors.text}]}>Selecciona el día</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow}>
          {days.map((d, i) => {
            const active = d.getTime() === day.getTime();
            return (
              <Pressable
                key={d.getTime()}
                onPress={() => setDay(d)}
                style={[styles.day, {backgroundColor: active ? colors.primary : colors.surface, shadowColor: colors.shadow}]}>
                <Text style={[styles.dayTop, {color: active ? colors.onPrimary : colors.textMuted}]}>{dayLabel(d, i)}</Text>
                <Text style={[styles.dayNum, {color: active ? colors.onPrimary : colors.text}]}>{d.getDate()}</Text>
                <Text style={[styles.dayTop, {color: active ? colors.onPrimary : colors.textMuted}]}>{MONTHS[d.getMonth()]}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.section, {color: colors.text}]}>Horarios disponibles</Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : slots.length === 0 ? (
          <Text style={[styles.sub, {color: colors.textMuted, textAlign: 'left'}]}>
            No quedan horarios este día. Prueba con otro.
          </Text>
        ) : (
          <View style={styles.slots}>
            {slots.map(t => {
              const active = t === time;
              const busy = booked.includes(t);
              const h = Number(t.slice(0, 2));
              return (
                <Pressable
                  key={t}
                  disabled={busy}
                  onPress={() => setTime(t)}
                  style={[
                    styles.slot,
                    {backgroundColor: active ? colors.primary : busy ? colors.surfaceMuted : colors.surface, shadowColor: colors.shadow},
                    busy && styles.slotBusy,
                  ]}>
                  <Text style={[styles.slotTime, {color: active ? colors.onPrimary : colors.text}]}>{t}</Text>
                  <Text style={[styles.slotAp, {color: active ? colors.onPrimary : colors.textMuted}]}>{busy ? 'Ocupado' : h < 12 ? 'AM' : 'PM'}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={[styles.note, {backgroundColor: colors.primarySoft}]}>
          <IconClock width={20} height={20} color={colors.primary} />
          <Text style={[styles.noteText, {color: colors.textMuted}]}>
            Revisa bien el día y la hora: se registrará la cita con el doctor.
          </Text>
        </View>
      </ScrollView>
      <Pressable
        disabled={!time || saving}
        onPress={confirm}
        style={[styles.cta, {backgroundColor: colors.primary, opacity: !time || saving ? 0.5 : 1}]}>
        {saving ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            <Text style={[styles.ctaText, {color: colors.onPrimary}]}>Continuar con este horario</Text>
            <IconArrowRight width={20} height={20} color={colors.onPrimary} />
          </>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const shadow = {shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2};

const styles = StyleSheet.create({
  root: {flex: 1, paddingHorizontal: 20},
  content: {paddingBottom: 16},
  title: {fontFamily: fonts.bold, fontSize: 24, textAlign: 'center', marginTop: 22},
  sub: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 6},
  block: {marginTop: 18},
  section: {fontFamily: fonts.bold, fontSize: 16, marginTop: 24, marginBottom: 12},
  dayRow: {paddingRight: 8},
  day: {width: 72, height: 96, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginRight: 10, ...shadow},
  dayTop: {fontFamily: fonts.regular, fontSize: 12},
  dayNum: {fontFamily: fonts.bold, fontSize: 22, marginVertical: 2},
  loader: {marginVertical: 24},
  slots: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  slot: {width: '22.5%', height: 58, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', ...shadow},
  slotBusy: {opacity: 0.5, elevation: 0},
  slotTime: {fontFamily: fonts.bold, fontSize: 15},
  slotAp: {fontFamily: fonts.medium, fontSize: 10},
  note: {flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, padding: 14, marginTop: 24},
  noteText: {flex: 1, fontFamily: fonts.regular, fontSize: 12},
  cta: {height: 54, borderRadius: radius.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 6},
  ctaText: {fontFamily: fonts.semibold, fontSize: 16},
});
