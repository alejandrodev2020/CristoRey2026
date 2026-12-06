import React, {useCallback, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {appointmentService, IAppointment, STATUS_LABEL} from '../services/AppointmentService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconCalendar} from '../../../shared/icons';

export default function AppointmentsListScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<IAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await appointmentService.getMine();
      setItems([...list].sort((a, b) => b.dateQuery.localeCompare(a.dateQuery)));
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

  const statusColor = (s: number) => (s === 3 ? colors.danger : s === 2 || s === 1 ? colors.success : colors.primary);

  return (
    <SafeAreaView edges={['top']} style={[styles.root, {backgroundColor: colors.background}]}>
      <Text style={[styles.title, {color: colors.text}]}>Mis citas</Text>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={a => String(a.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          ListEmptyComponent={<Text style={[styles.empty, {color: colors.textMuted}]}>Aún no tienes citas.</Text>}
          renderItem={({item}) => {
            const d = new Date(item.dateQuery);
            return (
              <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
                <View style={[styles.icon, {backgroundColor: colors.primarySoft}]}>
                  <IconCalendar width={22} height={22} color={colors.primary} />
                </View>
                <View style={styles.body}>
                  <Text style={[styles.name, {color: colors.text}]} numberOfLines={1}>
                    {item.doctor ? `${item.doctor.firstName} ${item.doctor.lastName}` : 'Cita'}
                  </Text>
                  {!!item.motive && (
                    <Text style={[styles.motive, {color: colors.textMuted}]} numberOfLines={1}>
                      {item.motive}
                    </Text>
                  )}
                  <Text style={[styles.date, {color: colors.text}]}>
                    {d.toLocaleDateString('es-BO', {day: '2-digit', month: 'short', year: 'numeric'})} ·{' '}
                    {d.toLocaleTimeString('es-BO', {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/La_Paz'})}
                  </Text>
                </View>
                <Text style={[styles.status, {color: statusColor(item.statusId)}]}>
                  {STATUS_LABEL[item.statusId] ?? ''}
                </Text>
              </View>
            );
          }}
        />
      )}
      <Pressable onPress={() => navigation.navigate('BookSymptom')} style={[styles.cta, {backgroundColor: colors.primary}]}>
        <Text style={[styles.ctaText, {color: colors.onPrimary}]}>Nueva cita</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, paddingHorizontal: 20},
  title: {fontFamily: fonts.bold, fontSize: 26, marginTop: 14},
  loader: {marginTop: 40},
  list: {paddingVertical: 16},
  empty: {fontFamily: fonts.regular, textAlign: 'center', marginTop: 40},
  card: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 14, marginBottom: 12, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  icon: {width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  body: {flex: 1},
  name: {fontFamily: fonts.semibold, fontSize: 14},
  motive: {fontFamily: fonts.regular, fontSize: 12, marginTop: 1},
  date: {fontFamily: fonts.medium, fontSize: 12, marginTop: 4},
  status: {fontFamily: fonts.semibold, fontSize: 11, marginLeft: 8},
  cta: {height: 52, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', marginVertical: 10},
  ctaText: {fontFamily: fonts.semibold, fontSize: 16},
});
