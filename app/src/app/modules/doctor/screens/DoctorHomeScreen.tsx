import React, {useCallback, useMemo, useState} from 'react';
import {ActivityIndicator, Image, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {APPT_STATUS, boDate, boTime, doctorPanelService, IDoctorAppointment, IDoctorProfile} from '../services/DoctorPanelService';
import AppointmentCard from '../components/AppointmentCard';
import DoctorMenuButton from '../components/DoctorMenu';
import {IconBell, IconCalendar, IconCalendarTime, IconChevronDown, IconChevronRight, IconPlus, IconUsers} from '../../../shared/icons';

const HISTORY_PAGE = 5;

const logo = require('../../../../assets/images/tooth.png');

const AVAILABILITY: {id: number; label: string; color: string}[] = [
  {id: 1, label: 'Libre', color: '#16A36A'},
  {id: 2, label: 'Ocupado', color: '#F59E0B'},
  {id: 3, label: 'No disponible', color: '#DC2626'},
];

const greeting = () => {
  const h = Number(new Date().toLocaleTimeString('en-GB', {hour: '2-digit', hour12: false, timeZone: 'America/La_Paz'}));
  return h < 12 ? 'Buenos días,' : h < 19 ? 'Buenas tardes,' : 'Buenas noches,';
};

const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', {timeZone: 'America/La_Paz'});

export default function DoctorHomeScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<IDoctorProfile | null>(null);
  const [today, setToday] = useState<IDoctorAppointment[]>([]);
  const [upcoming, setUpcoming] = useState<IDoctorAppointment[]>([]);
  const [pending, setPending] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [picker, setPicker] = useState(false);
  const [recent, setRecent] = useState<IDoctorAppointment[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(0);
  const [histPage, setHistPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const filteredRecent = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recent
      .filter(h => filter === 0 || h.statusId === filter)
      .filter(h => {
        if (!q) return true;
        const n = `${h.patient?.firstName ?? ''} ${h.patient?.lastName ?? ''} ${h.motive ?? ''}`.toLowerCase();
        return n.includes(q);
      });
  }, [recent, search, filter]);

  const load = useCallback(async () => {
    try {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
      const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 90);
      const [list, count, me, latest] = await Promise.all([
        doctorPanelService.getAppointments(from, to, 300),
        doctorPanelService.getUnreadCount().catch(() => 0),
        doctorPanelService.getProfile().catch(() => null),
        doctorPanelService.getRecentHistories(HISTORY_PAGE, 0).catch(() => [] as IDoctorAppointment[]),
      ]);
      setRecent(latest);
      setHistPage(0);
      setHasMore(latest.length === HISTORY_PAGE);
      const todayKey = now.toLocaleDateString('en-CA', {timeZone: 'America/La_Paz'});
      setToday(list.filter(a => dayKey(a.dateQuery) === todayKey && a.statusId !== 3));
      // Las de los próximos 7 días (sin contar hoy), para que no haya que buscarlas en el calendario.
      const lastKey = new Date(now.getTime() + 7 * 86400000).toLocaleDateString('en-CA', {timeZone: 'America/La_Paz'});
      setUpcoming(list.filter(a => dayKey(a.dateQuery) > todayKey && dayKey(a.dateQuery) <= lastKey && a.statusId !== 3));
      setPending(list.filter(a => a.statusId === 1).length);
      setRejected(list.filter(a => a.statusId === 3).length);
      setUnread(count);
      if (me) setProfile(me);
    } catch {
      setToday([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await doctorPanelService.getRecentHistories(HISTORY_PAGE, histPage + 1);
      setRecent(prev => [...prev, ...next.filter(n => !prev.some(p => p.id === n.id))]);
      setHistPage(histPage + 1);
      setHasMore(next.length === HISTORY_PAGE);
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, histPage]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const changeAvailability = async (id: number) => {
    setPicker(false);
    const previous = profile;
    if (profile) setProfile({...profile, availabilityStatusId: id});
    try {
      await doctorPanelService.setAvailability(id);
    } catch (e) {
      setProfile(previous);
      Alert.alert('No se pudo cambiar', getFriendlyError(e), undefined, {variant: 'danger'});
    }
  };

  const status = AVAILABILITY.find(a => a.id === (profile?.availabilityStatusId ?? 1)) ?? AVAILABILITY[0];
  const fullName = profile ? `Dr. ${profile.firstName} ${profile.lastName}`.trim() : 'Mi consultorio';
  const patientsToday = new Set(today.map(a => a.patientId)).size;

  const stat = (
    label: string,
    value: number,
    link: string,
    tint: string,
    Icon: React.FC<any>,
    onPress: () => void,
  ) => (
    <Pressable onPress={onPress} style={[styles.stat, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
      <View style={[styles.statIcon, {backgroundColor: tint + '1F'}]}>
        <Icon width={22} height={22} color={tint} />
      </View>
      <Text style={[styles.statLabel, {color: colors.text}]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.statValue, {color: colors.text}]}>{value}</Text>
      <View style={styles.statLinkRow}>
        <Text style={[styles.statLink, {color: tint}]} numberOfLines={1}>{link}</Text>
        <IconChevronRight width={12} height={12} color={tint} />
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={200}
          onScroll={e => {
            const {layoutMeasurement, contentOffset, contentSize} = e.nativeEvent;
            if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 400) loadMore();
          }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
          <View style={styles.menuRow}>
            <DoctorMenuButton active="DoctorHome" />
          </View>
          <View style={styles.header}>
            <View>
              <Image source={logo} style={[styles.avatar, {backgroundColor: colors.surface, borderColor: colors.surface}]} />
              <View style={[styles.online, {backgroundColor: status.color, borderColor: colors.surface}]} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.hello, {color: colors.textMuted}]}>{greeting()}</Text>
              <Text style={[styles.name, {color: colors.text}]} numberOfLines={2}>{fullName}</Text>
              {!!profile?.specialty && (
                <Text style={[styles.specialty, {color: colors.primary}]} numberOfLines={1}>{profile.specialty}</Text>
              )}
              <Pressable onPress={() => setPicker(true)} style={[styles.pill, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
                <View style={[styles.pillDot, {backgroundColor: status.color}]} />
                <Text style={[styles.pillText, {color: colors.text}]}>{status.label}</Text>
                <IconChevronRight width={14} height={14} color={colors.textMuted} />
              </Pressable>
            </View>
            <Pressable onPress={() => navigation.navigate('DoctorNotifications')} hitSlop={10} style={styles.bell}>
              <IconBell width={26} height={26} color={colors.primary} />
              {unread > 0 && <View style={[styles.badge, {backgroundColor: colors.danger}]} />}
            </Pressable>
          </View>

          <View style={styles.stats}>
            {stat('Pacientes hoy', patientsToday, 'Ver agenda', colors.primary, IconUsers, () => navigation.navigate('DoctorCalendar'))}
            {stat('Pendientes', pending, 'Ver pendientes', '#F97316', IconCalendarTime, () => navigation.navigate('Agenda', {filter: 'pending'}))}
            {stat('Rechazadas', rejected, 'Ver rechazadas', colors.danger, IconCalendarTime, () => navigation.navigate('Agenda', {filter: 'rejected'}))}
          </View>

          <View style={[styles.panel, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
            <View style={styles.panelHead}>
              <IconCalendar width={22} height={22} color={colors.primary} />
              <Text style={[styles.panelTitle, {color: colors.text}]}>Agenda de hoy</Text>
              <Pressable onPress={() => navigation.navigate('DoctorCalendar')} style={[styles.calBtn, {backgroundColor: colors.primarySoft}]}>
                <IconCalendar width={14} height={14} color={colors.primary} />
                <Text style={[styles.calBtnText, {color: colors.primary}]}>Ver calendario</Text>
              </Pressable>
            </View>
            {loading ? (
              <ActivityIndicator color={colors.primary} style={styles.loader} />
            ) : today.length === 0 ? (
              <View style={[styles.empty, {backgroundColor: colors.surfaceMuted, borderColor: colors.border}]}>
                <View style={[styles.emptyIcon, {backgroundColor: colors.primarySoft}]}>
                  <IconCalendar width={26} height={26} color={colors.primary} />
                </View>
                <Text style={[styles.emptyTitle, {color: colors.text}]}>Sin citas hoy</Text>
                <Text style={[styles.emptyText, {color: colors.textMuted}]}>No hay consultas programadas para este día.</Text>
              </View>
            ) : (
              today.map(a => <AppointmentCard key={a.id} item={a} onChanged={load} />)
            )}
          </View>

          {upcoming.length > 0 && (
            <View style={[styles.panel, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              <View style={styles.panelHead}>
                <IconCalendarTime width={22} height={22} color={colors.primary} />
                <Text style={[styles.panelTitle, {color: colors.text}]}>Próximas citas</Text>
              </View>
              {upcoming.map(a => (
                <AppointmentCard key={a.id} item={a} showDate={boDate(a.dateQuery)} onChanged={load} />
              ))}
            </View>
          )}

          <View style={[styles.panel, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
            <View style={styles.panelHead}>
              <IconUsers width={22} height={22} color={colors.primary} />
              <Text style={[styles.panelTitle, {color: colors.text}]}>Últimas historias clínicas</Text>
            </View>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar paciente o motivo"
              placeholderTextColor={colors.textMuted}
              style={[styles.search, {color: colors.text, backgroundColor: colors.surfaceMuted, borderColor: colors.border}]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {[{id: 0, label: 'Todas'}, {id: 1, label: 'Pendientes'}, {id: 2, label: 'Aceptadas'}, {id: 3, label: 'Canceladas'}].map(c => (
                <Pressable
                  key={c.id}
                  onPress={() => setFilter(c.id)}
                  style={[styles.chip, {borderColor: colors.border, backgroundColor: filter === c.id ? colors.primary : colors.surface}]}>
                  <Text style={[styles.chipText, {color: filter === c.id ? colors.onPrimary : colors.text}]}>{c.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {loading ? (
              <ActivityIndicator color={colors.primary} style={styles.loader} />
            ) : filteredRecent.length === 0 ? (
              <Text style={[styles.emptyText, {color: colors.textMuted, marginTop: 14}]}>No hay historias para mostrar.</Text>
            ) : (
              filteredRecent.map(h => {
                const tint = h.statusId === 3 ? colors.danger : h.statusId === 2 ? colors.success : '#F97316';
                const pname = h.patient ? `${h.patient.firstName} ${h.patient.lastName}`.trim() : 'Paciente';
                return (
                  <View key={h.id} style={[styles.hrow, {borderBottomColor: colors.border}]}>
                    <View style={[styles.hbar, {backgroundColor: tint}]} />
                    <View style={styles.flex}>
                      <Text style={[styles.hname, {color: colors.text}]} numberOfLines={1}>{pname}</Text>
                      <Text style={[styles.hmeta, {color: colors.textMuted}]} numberOfLines={1}>
                        {boDate(h.dateQuery)} · {boTime(h.dateQuery)}{h.motive ? ` · ${h.motive}` : ''}
                      </Text>
                      <Text style={[styles.hstatus, {color: tint}]}>{APPT_STATUS[h.statusId] ?? ''}</Text>
                    </View>
                    <Pressable
                      onPress={() => navigation.navigate('DoctorAppointment', {appointment: h})}
                      style={[styles.manage, {backgroundColor: colors.primarySoft}]}>
                      <Text style={[styles.manageText, {color: colors.primary}]}>Gestionar</Text>
                    </Pressable>
                  </View>
                );
              })
            )}
            {!loading && hasMore && (
              <Pressable onPress={loadMore} disabled={loadingMore} style={[styles.more, {backgroundColor: colors.primarySoft}]}>
                {loadingMore ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Text style={[styles.manageText, {color: colors.primary}]}>Ver más</Text>
                )}
              </Pressable>
            )}
          </View>

        </ScrollView>

        <Pressable
          onPress={() => navigation.navigate('DoctorBook')}
          accessibilityLabel="Agregar cita"
          style={[styles.add, {bottom: Math.max(insets.bottom, 12) + 8, backgroundColor: colors.primary, shadowColor: colors.primary}]}>
          <IconPlus width={20} height={20} color={colors.onPrimary} />
          <Text style={[styles.addText, {color: colors.onPrimary}]}>Agregar cita</Text>
        </Pressable>
      </SafeAreaView>

      <Modal visible={picker} transparent animationType="fade" onRequestClose={() => setPicker(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPicker(false)}>
          <View style={[styles.sheet, {backgroundColor: colors.surface}]}>
            <Text style={[styles.sheetTitle, {color: colors.text}]}>Tu disponibilidad</Text>
            {AVAILABILITY.map(a => (
              <Pressable key={a.id} onPress={() => changeAvailability(a.id)} style={[styles.option, {borderBottomColor: colors.border}]}>
                <View style={[styles.pillDot, {backgroundColor: a.color}]} />
                <Text style={[styles.optionText, {color: colors.text}, a.id === status.id && {fontFamily: fonts.bold}]}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const cardShadow = {shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 2};

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  content: {paddingHorizontal: 18, paddingTop: 14, paddingBottom: 110},
  menuRow: {marginBottom: 12},
  header: {flexDirection: 'row', alignItems: 'flex-start', gap: 14},
  avatar: {width: 64, height: 64, borderRadius: 32, borderWidth: 3, resizeMode: 'contain'},
  online: {position: 'absolute', right: 0, bottom: 2, width: 16, height: 16, borderRadius: 8, borderWidth: 2},
  hello: {fontFamily: fonts.regular, fontSize: 14},
  name: {fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, includeFontPadding: false},
  specialty: {marginTop: 4, fontFamily: fonts.semibold, fontSize: 13},
  pill: {alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, ...cardShadow},
  pillDot: {width: 9, height: 9, borderRadius: 5},
  pillText: {fontFamily: fonts.semibold, fontSize: 13},
  bell: {padding: 4},
  badge: {position: 'absolute', top: 4, right: 5, width: 9, height: 9, borderRadius: 5},
  stats: {flexDirection: 'row', gap: 10, marginTop: 22},
  stat: {flex: 1, borderRadius: radius.lg, padding: 12, ...cardShadow},
  statIcon: {width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center'},
  statLabel: {marginTop: 12, fontFamily: fonts.medium, fontSize: 12},
  statValue: {fontFamily: fonts.bold, fontSize: 26, marginVertical: 2},
  statLinkRow: {flexDirection: 'row', alignItems: 'center', gap: 2},
  statLink: {flexShrink: 1, fontFamily: fonts.medium, fontSize: 11},
  panel: {marginTop: 18, borderRadius: radius.xl, padding: 16, ...cardShadow},
  panelHead: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14},
  panelTitle: {flex: 1, fontFamily: fonts.semibold, fontSize: 16},
  calBtn: {flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8},
  calBtnText: {fontFamily: fonts.semibold, fontSize: 12},
  loader: {marginVertical: 30},
  empty: {alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, paddingVertical: 28, paddingHorizontal: 16},
  emptyIcon: {width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center'},
  emptyTitle: {marginTop: 12, fontFamily: fonts.semibold, fontSize: 15},
  emptyText: {marginTop: 6, textAlign: 'center', fontFamily: fonts.regular, fontSize: fontSizes.small},
  search: {height: 44, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 14},
  chips: {gap: 8, paddingVertical: 12},
  chip: {borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7},
  chipText: {fontFamily: fonts.semibold, fontSize: 12},
  hrow: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth},
  hbar: {width: 4, alignSelf: 'stretch', borderRadius: 2},
  hname: {fontFamily: fonts.semibold, fontSize: 14},
  hmeta: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
  hstatus: {fontFamily: fonts.semibold, fontSize: 11, marginTop: 2},
  more: {alignSelf: 'center', minWidth: 120, height: 38, marginTop: 14, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22},
  manage: {borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8},
  manageText: {fontFamily: fonts.semibold, fontSize: 12},
  add: {position: 'absolute', right: 18, height: 54, paddingHorizontal: 22, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: {width: 0, height: 5}, elevation: 8},
  addText: {fontFamily: fonts.semibold, fontSize: 16},
  backdrop: {flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'center', paddingHorizontal: 30},
  sheet: {borderRadius: radius.xl, padding: 20},
  sheetTitle: {fontFamily: fonts.bold, fontSize: 17, marginBottom: 6},
  option: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth},
  optionText: {fontFamily: fonts.medium, fontSize: 15},
});
