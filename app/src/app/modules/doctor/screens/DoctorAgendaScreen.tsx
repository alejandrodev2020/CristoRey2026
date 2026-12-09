import React, {useCallback, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useRoute} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {boDate, doctorPanelService, IDoctorAppointment} from '../services/DoctorPanelService';
import AppointmentCard from '../components/AppointmentCard';

type Range = 'week' | 'month' | 'all';
const RANGES: {key: Range; label: string; days: number}[] = [
  {key: 'week', label: '7 días', days: 7},
  {key: 'month', label: '30 días', days: 30},
  {key: 'all', label: '90 días', days: 90},
];

export default function DoctorAgendaScreen() {
  const {colors} = useTheme();
  const filter = useRoute<any>().params?.filter as 'pending' | 'rejected' | undefined;
  const [range, setRange] = useState<Range>('week');
  const [items, setItems] = useState<IDoctorAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const days = RANGES.find(r => r.key === range)!.days;
      // Para ver rechazadas/pendientes también se mira el último mes.
      const from = filter ? new Date(Date.now() - 30 * 86400000) : new Date();
      const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
      setItems(await doctorPanelService.getAppointments(from, to, 200));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [range, filter]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  // Agrupa por día (hora de Bolivia) para leer la agenda como calendario.
  const sections = useMemo(() => {
    const groups = new Map<string, IDoctorAppointment[]>();
    items
      .filter(a => (filter === 'pending' ? a.statusId === 1 : filter === 'rejected' ? a.statusId === 3 : a.statusId !== 3))
      .forEach(a => {
        const k = boDate(a.dateQuery);
        groups.set(k, [...(groups.get(k) ?? []), a]);
      });
    return [...groups.entries()].map(([title, data]) => ({title, data}));
  }, [items, filter]);

  return (
    <SafeAreaView edges={['top']} style={[styles.root, {backgroundColor: colors.background}]}>
      <Text style={[styles.title, {color: colors.text}]}>{filter === 'pending' ? 'Citas pendientes' : filter === 'rejected' ? 'Citas rechazadas' : 'Mi agenda'}</Text>
      <View style={styles.chips}>
        {RANGES.map(r => (
          <Pressable
            key={r.key}
            onPress={() => setRange(r.key)}
            style={[styles.chip, {backgroundColor: range === r.key ? colors.primary : colors.surface, borderColor: colors.border}]}>
            <Text style={[styles.chipText, {color: range === r.key ? colors.onPrimary : colors.textMuted}]}>{r.label}</Text>
          </Pressable>
        ))}
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={a => String(a.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          ListEmptyComponent={<Text style={[styles.empty, {color: colors.textMuted}]}>Sin citas en este periodo.</Text>}
          renderSectionHeader={({section}) => (
            <Text style={[styles.day, {color: colors.textMuted}]}>{section.title.toUpperCase()}</Text>
          )}
          renderItem={({item}) => <AppointmentCard item={item} onChanged={load} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, paddingHorizontal: 20},
  title: {fontFamily: fonts.bold, fontSize: 26, marginTop: 14},
  chips: {flexDirection: 'row', gap: 8, marginTop: 14},
  chip: {borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7},
  chipText: {fontFamily: fonts.semibold, fontSize: 12},
  loader: {marginTop: 40},
  list: {paddingVertical: 16},
  day: {fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, marginBottom: 8, marginTop: 6},
  empty: {fontFamily: fonts.regular, textAlign: 'center', marginTop: 40},
});
