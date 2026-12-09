import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {useNavigation, useRoute} from '@react-navigation/native';
import {doctorService, IDoctor} from '../../doctors/services/DoctorService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import {IconChevronLeft, IconChevronRight, IconMapPin, IconUsers} from '../../../shared/icons';

const norm = (s?: string) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function BookDoctorScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const {symptom} = useRoute<any>().params;
  const [doctors, setDoctors] = useState<IDoctor[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    doctorService.getActive(50).then(setDoctors).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = norm(search.trim());
    if (!q) return doctors;
    return doctors.filter(d => norm(`${d.firstName} ${d.lastName} ${d.specialty ?? ''} ${d.ubication ?? ''}`).includes(q));
  }, [doctors, search]);

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <View style={styles.top}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back} accessibilityLabel="Volver">
            <IconChevronLeft width={26} height={26} color={colors.primary} />
          </Pressable>
          <View style={styles.titleBox}>
            <Text style={[styles.title, {color: colors.text}]}>Elegir Especialista</Text>
            <Text style={[styles.subtitle, {color: colors.primary}]}>{String(symptom.title).toUpperCase()}</Text>
          </View>
          <View style={styles.back} />
        </View>

        <View style={[styles.search, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar doctor por nombre o clínica..."
            placeholderTextColor={colors.placeholder}
            style={[styles.searchInput, {color: colors.text}]}
          />
        </View>
        <Text style={[styles.hint, {color: colors.textMuted}]}>Selecciona al especialista con quien deseas agendar tu cita.</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={d => String(d.id)}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={<Text style={[styles.hint, {color: colors.textMuted}]}>No hay doctores disponibles.</Text>}
            renderItem={({item}) => {
              const emergency = !!item.isEmergency;
              const chip = emergency ? colors.danger : colors.success;
              return (
                <Pressable
                  onPress={() => navigation.navigate('BookTime', {symptom, doctor: item})}
                  style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
                  <View style={[styles.photo, {backgroundColor: colors.primarySoft}]}>
                    {item.photo ? (
                      <Image source={{uri: `data:image/jpeg;base64,${item.photo}`}} style={styles.photoImg} resizeMode="contain" />
                    ) : (
                      <IconUsers width={40} height={40} color={colors.primary} />
                    )}
                    <LinearGradient
                      pointerEvents="none"
                      colors={[colors.surface + '00', colors.surface]}
                      start={{x: 0.6, y: 0}}
                      end={{x: 1, y: 0}}
                      style={StyleSheet.absoluteFill}
                    />
                  </View>
                  <View style={styles.body}>
                    <Text style={[styles.name, {color: colors.text}]} numberOfLines={2}>
                      {`${item.firstName} ${item.lastName}`.toUpperCase()}
                    </Text>
                    {!!item.specialty && (
                      <Text style={[styles.spec, {color: colors.primary}]} numberOfLines={1}>{item.specialty}</Text>
                    )}
                    {!!item.ubication && (
                      <View style={styles.locRow}>
                        <IconMapPin width={11} height={11} color={colors.textMuted} />
                        <Text style={[styles.loc, {color: colors.textMuted}]} numberOfLines={1}>{item.ubication}</Text>
                      </View>
                    )}
                    <View style={[styles.chip, {backgroundColor: chip + '1F'}]}>
                      <View style={[styles.chipDot, {backgroundColor: chip}]} />
                      <Text style={[styles.chipText, {color: chip}]}>{emergency ? 'Emergencias' : 'Disponible'}</Text>
                    </View>
                  </View>
                  <View style={[styles.arrow, {backgroundColor: colors.primarySoft}]}>
                    <IconChevronRight width={18} height={18} color={colors.primary} />
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10},
  back: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center'},
  titleBox: {flex: 1, alignItems: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 20},
  subtitle: {fontFamily: fonts.medium, fontSize: 11, letterSpacing: 0.6, marginTop: 2},
  search: {marginHorizontal: 20, marginTop: 14, borderRadius: radius.lg, paddingHorizontal: 16, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  searchInput: {height: 48, fontFamily: fonts.regular, fontSize: 13},
  hint: {fontFamily: fonts.regular, fontSize: 12, textAlign: 'center', marginTop: 14, paddingHorizontal: 20},
  loader: {marginTop: 40},
  list: {paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24},
  card: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, marginBottom: 14, overflow: 'hidden', height: 104, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  photo: {width: '38%', height: '100%', alignItems: 'center', justifyContent: 'center'},
  photoImg: {width: '100%', height: '100%'},
  body: {flex: 1, paddingLeft: 4, paddingRight: 6},
  name: {fontFamily: fonts.bold, fontSize: 11, lineHeight: 15},
  spec: {fontFamily: fonts.semibold, fontSize: 10, marginTop: 4},
  locRow: {flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4},
  loc: {flex: 1, fontFamily: fonts.regular, fontSize: 10},
  chip: {flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3, marginTop: 6},
  chipDot: {width: 6, height: 6, borderRadius: 3},
  chipText: {fontFamily: fonts.semibold, fontSize: 9},
  arrow: {width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginRight: 10},
});
