import React, {useCallback, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {doctorPanelService, INotification} from '../services/DoctorPanelService';
import {IconBell} from '../../../shared/icons';

export default function DoctorNotificationsScreen() {
  const {colors} = useTheme();
  const [items, setItems] = useState<INotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await doctorPanelService.getNotifications();
      setItems([...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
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

  const open = async (n: INotification) => {
    if (n.isRead) return;
    setItems(prev => prev.map(i => (i.id === n.id ? {...i, isRead: true} : i)));
    try {
      await doctorPanelService.setRead(n.id, true);
    } catch {
      setItems(prev => prev.map(i => (i.id === n.id ? {...i, isRead: false} : i)));
    }
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.root, {backgroundColor: colors.background}]}>
      <Text style={[styles.title, {color: colors.text}]}>Avisos</Text>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={n => String(n.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          ListEmptyComponent={<Text style={[styles.empty, {color: colors.textMuted}]}>No tienes notificaciones.</Text>}
          renderItem={({item}) => (
            <Pressable
              onPress={() => open(item)}
              style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow, opacity: item.isRead ? 0.7 : 1}]}>
              <View style={[styles.icon, {backgroundColor: colors.primarySoft}]}>
                <IconBell width={20} height={20} color={colors.primary} />
              </View>
              <View style={styles.body}>
                <Text style={[styles.name, {color: colors.text}]}>{item.title}</Text>
                <Text style={[styles.msg, {color: colors.textMuted}]}>{item.message}</Text>
                <Text style={[styles.date, {color: colors.textMuted}]}>
                  {new Date(item.createdAt + (item.createdAt.endsWith('Z') ? '' : 'Z')).toLocaleString('es-BO', {
                    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/La_Paz',
                  })}
                </Text>
              </View>
              {!item.isRead && <View style={[styles.dot, {backgroundColor: colors.primary}]} />}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, paddingHorizontal: 20},
  title: {fontFamily: fonts.bold, fontSize: 26, marginTop: 14},
  loader: {marginTop: 40},
  list: {paddingVertical: 16},
  empty: {fontFamily: fonts.regular, textAlign: 'center', marginTop: 40},
  card: {flexDirection: 'row', alignItems: 'flex-start', borderRadius: radius.lg, padding: 14, marginBottom: 12, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  icon: {width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  body: {flex: 1},
  name: {fontFamily: fonts.semibold, fontSize: 14},
  msg: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
  date: {fontFamily: fonts.regular, fontSize: 11, marginTop: 6},
  dot: {width: 10, height: 10, borderRadius: 5, marginTop: 4, marginLeft: 8},
});
