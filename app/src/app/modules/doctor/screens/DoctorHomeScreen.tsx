import React, {useCallback, useState} from 'react';
import {ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {authService} from '../../auth/services/AuthService';
import {doctorPanelService, IDoctorAppointment} from '../services/DoctorPanelService';
import AppointmentCard from '../components/AppointmentCard';
import {IconBell} from '../../../shared/icons';

export default function DoctorHomeScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [name, setName] = useState('');
  const [today, setToday] = useState<IDoctorAppointment[]>([]);
  const [pending, setPending] = useState(0);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const now = new Date();
      const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
      const [list, count] = await Promise.all([
        doctorPanelService.getAppointments(now, weekEnd),
        doctorPanelService.getUnreadCount().catch(() => 0),
      ]);
      const todayKey = now.toLocaleDateString('en-CA', {timeZone: 'America/La_Paz'});
      const key = (a: IDoctorAppointment) =>
        new Date(a.dateQuery).toLocaleDateString('en-CA', {timeZone: 'America/La_Paz'});
      setToday(list.filter(a => key(a) === todayKey && a.statusId !== 3));
      setPending(list.filter(a => a.statusId === 1).length);
      setUnread(count);
    } catch {
      setToday([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      authService.getUser().then(u => setName(u?.firstName?.split(' ')[0] ?? ''));
      load();
    }, [load]),
  );

  const stat = (label: string, value: number, onPress: () => void) => (
    <Pressable onPress={onPress} style={[styles.stat, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
      <Text style={[styles.statValue, {color: colors.primary}]}>{value}</Text>
      <Text style={[styles.statLabel, {color: colors.textMuted}]}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.root, {backgroundColor: colors.background}]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={[styles.hello, {color: colors.textMuted}]}>Bienvenido, doctor</Text>
            <Text style={[styles.title, {color: colors.text}]}>{name ? `Dr. ${name}` : 'Mi consultorio'}</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('Avisos')} style={[styles.bell, {backgroundColor: colors.primarySoft}]}>
            <IconBell width={22} height={22} color={colors.primary} />
            {unread > 0 && (
              <View style={[styles.badge, {backgroundColor: colors.danger}]}>
                <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <View style={styles.stats}>
          {stat('Citas de hoy', today.length, () => navigation.navigate('Agenda'))}
          {stat('Por aceptar', pending, () => navigation.navigate('Agenda'))}
          {stat('Avisos nuevos', unread, () => navigation.navigate('Avisos'))}
        </View>

        <Text style={[styles.section, {color: colors.text}]}>Agenda de hoy</Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : today.length === 0 ? (
          <Text style={[styles.empty, {color: colors.textMuted}]}>No tienes citas para hoy.</Text>
        ) : (
          today.map(a => <AppointmentCard key={a.id} item={a} onChanged={load} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  content: {padding: 20, paddingBottom: 32},
  header: {flexDirection: 'row', alignItems: 'center', marginBottom: 18},
  hello: {fontFamily: fonts.regular, fontSize: 13},
  title: {fontFamily: fonts.bold, fontSize: 24},
  bell: {width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  badge: {position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4},
  badgeText: {color: '#fff', fontFamily: fonts.bold, fontSize: 10},
  stats: {flexDirection: 'row', gap: 10, marginBottom: 22},
  stat: {flex: 1, borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  statValue: {fontFamily: fonts.bold, fontSize: 26},
  statLabel: {fontFamily: fonts.medium, fontSize: 11, marginTop: 2, textAlign: 'center'},
  section: {fontFamily: fonts.semibold, fontSize: 17, marginBottom: 12},
  loader: {marginTop: 30},
  empty: {fontFamily: fonts.regular, textAlign: 'center', marginTop: 24},
});
