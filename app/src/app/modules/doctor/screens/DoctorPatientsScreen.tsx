import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import {doctorPanelService, IPatientLite} from '../services/DoctorPanelService';
import DoctorMenuButton from '../components/DoctorMenu';
import {IconPlus} from '../../../shared/icons';

export default function DoctorPatientsScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<IPatientLite[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const first = useRef(true);

  const load = useCallback(async (text: string) => {
    try {
      setItems(await doctorPanelService.getPatients(text.trim()));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(search);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load]),
  );

  // Búsqueda en el servidor, con una pausa corta mientras escribe.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => load(search), 350);
    return () => clearTimeout(t);
  }, [search, load]);

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top']} style={styles.flex}>
        <View style={styles.top}>
          <DoctorMenuButton active="DoctorPatients" />
          <View style={styles.titleBox}>
            <Text style={[styles.title, {color: colors.text}]}>Pacientes</Text>
            <Text style={[styles.subtitle, {color: colors.textMuted}]}>{items.length} registrados</Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('DoctorCreatePatient')}
            accessibilityLabel="Crear paciente"
            style={[styles.add, {backgroundColor: colors.primary, shadowColor: colors.primary}]}>
            <IconPlus width={22} height={22} color={colors.onPrimary} />
          </Pressable>
        </View>

        <View style={[styles.search, {backgroundColor: colors.surface, borderColor: colors.border}]}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por nombre, C.I. o celular"
            placeholderTextColor={colors.placeholder}
            style={[styles.searchInput, {color: colors.text}]}
          />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <FlatList
            data={items}
            keyExtractor={p => String(p.id)}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={<Text style={[styles.empty, {color: colors.textMuted}]}>Sin pacientes.</Text>}
            renderItem={({item}) => (
              <Pressable
                onPress={() =>
                  navigation.navigate('DoctorPatientTeeth', {patientId: item.id, name: `${item.firstName} ${item.lastName ?? ''}`.trim()})
                }
                style={[styles.card, {backgroundColor: colors.surface, borderColor: colors.border}]}>
                <Text style={[styles.name, {color: colors.text}]} numberOfLines={1}>{`${item.firstName} ${item.lastName ?? ''}`.trim()}</Text>
                {!!item.phone && <Text style={[styles.meta, {color: colors.textMuted}]}>{item.phone}</Text>}
                <Text style={[styles.meta, {color: colors.primary}]}>Ver historial dental</Text>
              </Pressable>
            )}
          />
        )}

        <Pressable
          onPress={() => navigation.navigate('DoctorCreatePatient')}
          style={[styles.fab, {backgroundColor: colors.primary, shadowColor: colors.primary}]}>
          <IconPlus width={18} height={18} color={colors.onPrimary} />
          <Text style={[styles.fabText, {color: colors.onPrimary}]}>Crear paciente</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10},
  titleBox: {flex: 1, alignItems: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 20},
  subtitle: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
  add: {width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 3},
  search: {marginHorizontal: 16, marginTop: 14, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14},
  searchInput: {fontFamily: fonts.regular, fontSize: 14, height: 46},
  loader: {marginTop: 40},
  list: {paddingHorizontal: 16, paddingTop: 14, paddingBottom: 90, gap: 10},
  empty: {fontFamily: fonts.regular, textAlign: 'center', marginTop: 40},
  card: {borderRadius: radius.lg, borderWidth: 1, padding: 16},
  name: {fontFamily: fonts.semibold, fontSize: 15},
  meta: {fontFamily: fonts.regular, fontSize: 12, marginTop: 4},
  fab: {position: 'absolute', left: 16, right: 16, bottom: 16, height: 50, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 4},
  fabText: {fontFamily: fonts.bold, fontSize: 14},
});
