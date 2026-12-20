import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Animated, FlatList, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {appointmentService, IAppointment, STATUS_LABEL} from '../services/AppointmentService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import {IconCalendarCheck, IconCalendarPlus, IconCalendarX, IconClock, IconStethoscope} from '../../../shared/icons';

const TZ = 'America/La_Paz';
const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const PENDING = '#F59E0B';

type Tab = 'next' | 'past';

const parts = (iso: string) => {
  const d = new Date(iso);
  const [y, m, day] = d.toLocaleDateString('en-CA', {timeZone: TZ}).split('-').map(Number);
  const time = d.toLocaleTimeString('es-BO', {hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ}).replace(/\s?([ap])\.?\s?m\.?/i, ' $1. m.');
  const weekday = d.toLocaleDateString('es-BO', {weekday: 'long', timeZone: TZ});
  return {year: y, month: MONTHS[m - 1], day, time, weekday};
};

/** Aparece con un leve desplazamiento; el retraso crece con la posición para un efecto escalonado. */
function Reveal({index, children}: {index: number; children: React.ReactNode}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {toValue: 1, duration: 320, delay: Math.min(index, 8) * 60, useNativeDriver: true}).start();
  }, [v, index]);
  return (
    <Animated.View style={{opacity: v, transform: [{translateY: v.interpolate({inputRange: [0, 1], outputRange: [14, 0]})}]}}>
      {children}
    </Animated.View>
  );
}

export default function AppointmentsListScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<IAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>('next');

  const load = useCallback(async () => {
    try {
      setItems(await appointmentService.getMine());
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const {next, past} = useMemo(() => {
    const now = Date.now();
    const upcoming = items.filter(a => a.statusId !== 3 && new Date(a.dateQuery).getTime() >= now - 60 * 60 * 1000);
    const rest = items.filter(a => !upcoming.includes(a));
    return {
      next: [...upcoming].sort((a, b) => a.dateQuery.localeCompare(b.dateQuery)),
      past: [...rest].sort((a, b) => b.dateQuery.localeCompare(a.dateQuery)),
    };
  }, [items]);
  const data = tab === 'next' ? next : past;

  const statusOf = (s: number) =>
    s === 3
      ? {color: colors.danger, Icon: IconCalendarX}
      : s === 2
        ? {color: colors.success, Icon: IconCalendarCheck}
        : {color: PENDING, Icon: IconClock};

  const tabButton = (id: Tab, label: string, count: number) => {
    const on = tab === id;
    return (
      <Pressable
        key={id}
        onPress={() => setTab(id)}
        style={[styles.tab, on && {backgroundColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 3}]}>
        <Text style={[styles.tabText, {color: on ? colors.onPrimary : colors.textMuted}]}>{label}</Text>
        <View style={[styles.count, {backgroundColor: on ? 'rgba(255,255,255,0.25)' : colors.primarySoft}]}>
          <Text style={[styles.countText, {color: on ? colors.onPrimary : colors.primary}]}>{count}</Text>
        </View>
      </Pressable>
    );
  };

  const book = () => navigation.navigate('BookSymptom');

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top']} style={styles.flex}>
        <View style={styles.head}>
          <Text style={[styles.title, {color: colors.text}]}>Mis citas</Text>
          <Text style={[styles.subtitle, {color: colors.textMuted}]}>
            {next.length === 0 ? 'No tienes citas próximas' : next.length === 1 ? 'Tienes 1 cita próxima' : `Tienes ${next.length} citas próximas`}
          </Text>
        </View>

        <View style={[styles.tabs, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
          {tabButton('next', 'Próximas', next.length)}
          {tabButton('past', 'Historial', past.length)}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <FlatList
            key={tab}
            data={data}
            keyExtractor={a => String(a.id)}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
            ListEmptyComponent={
              <View style={styles.empty}>
                <View style={[styles.emptyIcon, {backgroundColor: colors.primarySoft}]}>
                  <IconCalendarPlus width={38} height={38} color={colors.primary} />
                </View>
                <Text style={[styles.emptyTitle, {color: colors.text}]}>
                  {tab === 'next' ? 'Sin citas próximas' : 'Aún no hay historial'}
                </Text>
                <Text style={[styles.emptyText, {color: colors.textMuted}]}>
                  {tab === 'next' ? 'Agenda tu consulta en menos de un minuto.' : 'Aquí verás tus citas pasadas y canceladas.'}
                </Text>
              </View>
            }
            renderItem={({item, index}) => {
              const p = parts(item.dateQuery);
              const st = statusOf(item.statusId);
              return (
                <Reveal index={index}>
                  <Pressable
                    style={({pressed}) => [
                      styles.card,
                      {backgroundColor: colors.surface, shadowColor: colors.shadow, transform: [{scale: pressed ? 0.98 : 1}]},
                    ]}>
                    <View style={[styles.accent, {backgroundColor: st.color}]} />
                    <View style={[styles.dateBox, {backgroundColor: st.color + '1A'}]}>
                      <Text style={[styles.dateMonth, {color: st.color}]}>{p.month}</Text>
                      <Text style={[styles.dateDay, {color: colors.text}]}>{p.day}</Text>
                    </View>
                    <View style={styles.body}>
                      <View style={styles.line}>
                        <IconStethoscope width={15} height={15} color={colors.primary} />
                        <Text style={[styles.name, {color: colors.text}]} numberOfLines={1}>
                          {item.doctor ? `${item.doctor.firstName} ${item.doctor.lastName}` : 'Cita'}
                        </Text>
                      </View>
                      {!!item.motive && (
                        <Text style={[styles.motive, {color: colors.textMuted}]} numberOfLines={1}>{item.motive}</Text>
                      )}
                      <View style={styles.line}>
                        <IconClock width={14} height={14} color={colors.textMuted} />
                        <Text style={[styles.time, {color: colors.text}]} numberOfLines={1}>
                          {p.weekday.charAt(0).toUpperCase() + p.weekday.slice(1)} · {p.time}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.pill, {backgroundColor: st.color + '1A'}]}>
                      <st.Icon width={13} height={13} color={st.color} />
                      <Text style={[styles.pillText, {color: st.color}]}>{STATUS_LABEL[item.statusId] ?? ''}</Text>
                    </View>
                  </Pressable>
                </Reveal>
              );
            }}
          />
        )}

        <Pressable
          onPress={book}
          style={({pressed}) => [
            styles.cta,
            {backgroundColor: colors.primary, shadowColor: colors.primary, transform: [{scale: pressed ? 0.97 : 1}]},
          ]}>
          <IconCalendarPlus width={22} height={22} color={colors.onPrimary} />
          <Text style={[styles.ctaText, {color: colors.onPrimary}]}>Nueva cita</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1, paddingHorizontal: 20},
  head: {marginTop: 14},
  title: {fontFamily: fonts.bold, fontSize: 28},
  subtitle: {fontFamily: fonts.regular, fontSize: 13, marginTop: 2},
  tabs: {flexDirection: 'row', borderRadius: radius.pill, padding: 4, marginTop: 16, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  tab: {flex: 1, height: 42, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  tabText: {fontFamily: fonts.semibold, fontSize: 13},
  count: {minWidth: 22, height: 20, borderRadius: 10, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center'},
  countText: {fontFamily: fonts.bold, fontSize: 11},
  loader: {marginTop: 40},
  list: {paddingTop: 16, paddingBottom: 12, flexGrow: 1},
  card: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, paddingVertical: 14, paddingRight: 12, paddingLeft: 18, marginBottom: 12, overflow: 'hidden', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  accent: {position: 'absolute', left: 0, top: 0, bottom: 0, width: 5},
  dateBox: {width: 54, height: 60, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  dateMonth: {fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1},
  dateDay: {fontFamily: fonts.bold, fontSize: 22, lineHeight: 26},
  body: {flex: 1, gap: 3},
  line: {flexDirection: 'row', alignItems: 'center', gap: 6},
  name: {flex: 1, fontFamily: fonts.semibold, fontSize: 14},
  motive: {fontFamily: fonts.regular, fontSize: 12},
  time: {flex: 1, fontFamily: fonts.medium, fontSize: 12},
  pill: {position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 4},
  pillText: {fontFamily: fonts.semibold, fontSize: 10},
  empty: {alignItems: 'center', marginTop: 50, paddingHorizontal: 20},
  emptyIcon: {width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center'},
  emptyTitle: {fontFamily: fonts.bold, fontSize: 17, marginTop: 18},
  emptyText: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 6},
  cta: {height: 54, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 6, marginBottom: 12, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: {width: 0, height: 6}, elevation: 6},
  ctaText: {fontFamily: fonts.bold, fontSize: 16},
});
