import React, {useCallback, useMemo, useState, useRef} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import {doctorPanelService, IDoctorAppointment} from '../services/DoctorPanelService';
import DoctorMenuButton from '../components/DoctorMenu';
import QuickBookModal from '../components/QuickBookModal';
import {IconChevronLeft, IconChevronRight} from '../../../shared/icons';

const TZ = 'America/La_Paz';
const HOUR_H = 54;
const TIME_W = 44;
const DAY_W = 64;
const DAY_NAMES = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const apptDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA', {timeZone: TZ});
const apptMinutes = (iso: string) => {
  const [h, m] = new Date(iso).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ}).split(':');
  return Number(h) * 60 + Number(m);
};
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'a. m.' : 'p. m.'}`;
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-BO', {hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ}).replace(/\s?([ap])\.?\s?m\.?/i, ' $1. m.');

/** Lunes de la semana (hora local del teléfono) desplazado `offset` semanas. */
const weekStart = (offset: number) => {
  const now = new Date();
  const today = new Date(now.toLocaleDateString('en-CA', {timeZone: TZ}) + 'T00:00:00');
  const dow = (today.getDay() + 6) % 7;
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - dow + offset * 7);
};

export default function DoctorCalendarScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<IDoctorAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [quick, setQuick] = useState<{date: Date; time: string} | null>(null);

  const start = useMemo(() => weekStart(offset), [offset]);
  const days = useMemo(() => Array.from({length: 7}, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)), [start]);
  const todayKey = new Date().toLocaleDateString('en-CA', {timeZone: TZ});

  // El domingo, sin citas ese día, lo útil es la semana que empieza mañana (solo al entrar).
  const jumped = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setLoading(true);
      doctorPanelService
        .getAppointments(days[0], days[6], 200)
        .then(list => {
          if (!alive) return;
          const active = list.filter(a => a.statusId !== 3);
          setItems(active);
          if (!jumped.current) {
            jumped.current = true;
            const now = new Date();
            const key = now.toLocaleDateString('en-CA', {timeZone: TZ});
            const isSunday = new Date(`${key}T12:00:00`).getDay() === 0;
            if (isSunday && !active.some(a => apptDay(a.dateQuery) === key)) setOffset(1);
          }
        })
        .catch(() => alive && setItems([]))
        .finally(() => alive && setLoading(false));
      return () => {
        alive = false;
      };
    }, [days, reload]),
  );

  const minutes = items.map(a => apptMinutes(a.dateQuery));
  const firstHour = Math.min(8, ...minutes.map(m => Math.floor(m / 60)));
  const lastHour = Math.max(20, ...minutes.map(m => Math.floor(m / 60) + 1));
  const hours = Array.from({length: lastHour - firstHour}, (_, i) => firstHour + i);
  const gridW = TIME_W + DAY_W * 7;

  const range = `${days[0].getDate()} ${MONTHS[days[0].getMonth()]} - ${days[6].getDate()} ${MONTHS[days[6].getMonth()]} ${days[6].getFullYear()}`;

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top']} style={styles.flex}>
        <View style={styles.top}>
          <DoctorMenuButton active="DoctorCalendar" />
          <View style={styles.titleBox}>
            <Text style={[styles.title, {color: colors.text}]}>Calendario</Text>
            <Text style={[styles.subtitle, {color: colors.textMuted}]}>Agenda semanal</Text>
          </View>
          <View style={styles.spacer} />
        </View>

        <View style={[styles.weekCard, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
          <Pressable onPress={() => setOffset(o => o - 1)} style={[styles.arrow, {backgroundColor: colors.primarySoft}]} accessibilityLabel="Semana anterior">
            <IconChevronLeft width={20} height={20} color={colors.primary} />
          </Pressable>
          <View style={styles.weekText}>
            <Text style={[styles.weekLabel, {color: colors.textMuted}]}>SEMANA</Text>
            <Text style={[styles.weekRange, {color: colors.text}]}>{range}</Text>
          </View>
          <Pressable onPress={() => setOffset(o => o + 1)} style={[styles.arrow, {backgroundColor: colors.primarySoft}]} accessibilityLabel="Semana siguiente">
            <IconChevronRight width={20} height={20} color={colors.primary} />
          </Pressable>
        </View>

        <Pressable onPress={() => setOffset(0)} style={[styles.today, {backgroundColor: colors.primarySoft}]}>
          <Text style={[styles.todayText, {color: colors.primary}]}>Ir a hoy</Text>
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.gridWrap, {backgroundColor: colors.surface, borderColor: colors.border}]}>
          <View style={{width: gridW, flex: 1}}>
            <View style={[styles.headRow, {width: gridW, backgroundColor: colors.surface, borderBottomColor: colors.border}]}>
              <View style={{width: TIME_W}} />
              {days.map((d, i) => {
                const isToday = keyOf(d) === todayKey;
                return (
                  <View key={i} style={[styles.headCell, {borderLeftColor: colors.border}, isToday && {backgroundColor: '#DCFCE7'}]}>
                    <Text style={[styles.headDay, {color: colors.text}]}>{DAY_NAMES[i]}</Text>
                    <Text style={[styles.headDate, {color: colors.textMuted}]}>{`${MONTHS[d.getMonth()]} ${d.getDate()}`}</Text>
                  </View>
                );
              })}
            </View>
            <ScrollView style={styles.flex} showsVerticalScrollIndicator={false}>
              <View style={styles.body}>
                <View style={{width: TIME_W}}>
                  {hours.map(h => (
                    <View key={h} style={[styles.timeCell, {height: HOUR_H}]}>
                      <Text style={[styles.hourText, {color: colors.text}]}>{hourLabel(h)}</Text>
                      <Text style={[styles.halfText, {color: colors.textMuted}]}>30</Text>
                    </View>
                  ))}
                </View>
                {days.map((d, i) => {
                  const key = keyOf(d);
                  const dayItems = items.filter(a => apptDay(a.dateQuery) === key);
                  return (
                    <View key={i} style={[styles.dayCol, {borderLeftColor: colors.border}, key === todayKey && {backgroundColor: '#F0FDF4'}]}>
                      {hours.map(h => (
                        <View key={h} style={[styles.slot, {height: HOUR_H, borderBottomColor: colors.border}]}>
                          <View style={[styles.half, {borderTopColor: colors.border}]} />
                          {[0, 30].map(m => {
                            const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
                            return (
                              <Pressable
                                key={m}
                                disabled={at <= new Date()}
                                onPress={() => setQuick({date: d, time: `${String(h).padStart(2, '0')}:${m === 0 ? '00' : '30'}`})}
                                style={styles.tap}
                              />
                            );
                          })}
                        </View>
                      ))}
                      {dayItems.map(a => {
                        const top = ((apptMinutes(a.dateQuery) - firstHour * 60) / 60) * HOUR_H;
                        const accepted = a.statusId === 2;
                        const tint = accepted ? '#16A36A' : '#F97316';
                        return (
                          <Pressable
                            key={a.id}
                            onPress={() => navigation.navigate('DoctorAppointment', {appointment: a})}
                            style={[styles.event, {top: top + 2, backgroundColor: accepted ? '#DCFCE7' : '#FFEDD5', borderColor: tint}]}>
                            <Text style={[styles.eventTime, {color: colors.text}]} numberOfLines={1}>{timeLabel(a.dateQuery)}</Text>
                            <Text style={[styles.eventName, {color: colors.text}]} numberOfLines={1}>
                              {a.patient ? `${a.patient.firstName} ${a.patient.lastName}` : 'Paciente'}
                            </Text>
                            {!!a.motive && <Text style={[styles.eventMotive, {color: colors.textMuted}]} numberOfLines={1}>{a.motive}</Text>}
                          </Pressable>
                        );
                      })}
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </ScrollView>
        <QuickBookModal
          slot={quick}
          onClose={() => setQuick(null)}
          onCreated={() => {
            setQuick(null);
            setReload(r => r + 1);
          }}
        />
        {loading && <ActivityIndicator color={colors.primary} style={styles.loader} />}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10},
  titleBox: {flex: 1, alignItems: 'center'},
  spacer: {width: 44},
  title: {fontFamily: fonts.bold, fontSize: 20},
  subtitle: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
  weekCard: {flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 14, padding: 10, borderRadius: radius.lg, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  arrow: {width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center'},
  weekText: {flex: 1, alignItems: 'center'},
  weekLabel: {fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 1},
  weekRange: {fontFamily: fonts.bold, fontSize: 14, marginTop: 2},
  today: {alignSelf: 'center', marginTop: 10, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 7},
  todayText: {fontFamily: fonts.semibold, fontSize: 12},
  gridWrap: {flex: 1, marginTop: 12, borderTopWidth: 1},
  headRow: {flexDirection: 'row', borderBottomWidth: 1},
  headCell: {width: DAY_W, alignItems: 'center', paddingVertical: 10, borderLeftWidth: StyleSheet.hairlineWidth},
  headDay: {fontFamily: fonts.bold, fontSize: 11},
  headDate: {fontFamily: fonts.regular, fontSize: 10, marginTop: 2},
  body: {flexDirection: 'row'},
  timeCell: {alignItems: 'center', paddingTop: 6},
  hourText: {fontFamily: fonts.semibold, fontSize: 10},
  halfText: {fontFamily: fonts.regular, fontSize: 9, marginTop: 14},
  dayCol: {width: DAY_W, borderLeftWidth: StyleSheet.hairlineWidth},
  slot: {borderBottomWidth: StyleSheet.hairlineWidth},
  tap: {height: HOUR_H / 2},
  half: {position: 'absolute', left: 0, right: 0, top: HOUR_H / 2, borderTopWidth: StyleSheet.hairlineWidth, opacity: 0.5},
  event: {position: 'absolute', left: 2, right: 2, height: HOUR_H - 6, borderWidth: 1, borderRadius: 8, paddingHorizontal: 5, paddingVertical: 3, overflow: 'hidden'},
  eventTime: {fontFamily: fonts.bold, fontSize: 9},
  eventName: {fontFamily: fonts.semibold, fontSize: 9, marginTop: 1},
  eventMotive: {fontFamily: fonts.regular, fontSize: 8, marginTop: 1},
  loader: {position: 'absolute', alignSelf: 'center', top: '55%'},
});
