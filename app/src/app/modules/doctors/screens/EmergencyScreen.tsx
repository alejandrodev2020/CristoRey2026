import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Animated, FlatList, Image, Linking, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {doctorService, IDoctor} from '../services/DoctorService';
import MiniMap from '../../../shared/components/MiniMap';
import {distanceKm, formatDistance, getCurrentCoords, ICoords} from '../../../shared/utils/location';
import AuthBackground from '../../../shared/components/AuthBackground';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {
  IconBrandWhatsapp,
  IconChevronLeft,
  IconClock,
  IconMapPin,
  IconPhone,
  IconSearch,
  IconUsers,
  IconX,
} from '../../../shared/icons';

/** Entra con resorte y retraso escalonado según su posición en la lista. */
function Reveal({index, children}: {index: number; children: React.ReactNode}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, {toValue: 1, delay: Math.min(index, 6) * 90, friction: 8, tension: 60, useNativeDriver: true}).start();
  }, [v, index]);
  return (
    <Animated.View style={{opacity: v, transform: [{translateY: v.interpolate({inputRange: [0, 1], outputRange: [28, 0]})}, {scale: v.interpolate({inputRange: [0, 1], outputRange: [0.96, 1]})}]}}>
      {children}
    </Animated.View>
  );
}

const WA = '#1FA855';
const MESSAGE = 'Hola doctor, tengo una emergencia dental. Le escribo desde MiDentista.';

const digits = (phone?: string) => (phone ?? '').replace(/\D/g, '');
/** wa.me exige código de país: los celulares de Bolivia (8 dígitos) van con 591. */
const whatsappNumber = (phone?: string) => {
  const n = digits(phone);
  return n.length === 8 ? `591${n}` : n;
};

const norm = (t?: string) => (t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const open = (url: string, fail: string) => {
  Linking.openURL(url).catch(() => Alert.alert('No se pudo abrir', fail));
};

/** Coordenadas o enlace de la clínica; si no hay, se busca la dirección escrita. */
const mapUrl = (d: IDoctor) => {
  if (d.latitude && d.longitude) return `https://www.google.com/maps/dir/?api=1&destination=${d.latitude},${d.longitude}`;
  if (d.link?.trim()) return d.link.trim();
  const address = d.ubication?.trim();
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
};

export default function EmergencyScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [doctors, setDoctors] = useState<IDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setFailed(false);
    doctorService
      .getEmergency()
      .then(setDoctors)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const [coords, setCoords] = useState<ICoords | null>(null);
  const [locating, setLocating] = useState(true);
  useEffect(() => {
    getCurrentCoords().then(setCoords).finally(() => setLocating(false));
  }, []);

  /** Del más cercano al más lejano; los que no tienen coordenadas van al final. */
  const sorted = useMemo(() => {
    const list = doctors.map(d => ({
      ...d,
      km: coords && d.latitude && d.longitude ? distanceKm(coords, {latitude: d.latitude, longitude: d.longitude}) : null,
    }));
    return coords ? list.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity)) : list;
  }, [doctors, coords]);
  const nearestId = sorted[0]?.km != null ? sorted[0].id : null;

  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const q = norm(search.trim());
    if (!q) return sorted;
    return sorted.filter(d => norm(`${d.firstName} ${d.lastName} ${d.specialty ?? ''} ${d.ubication ?? ''}`).includes(q));
  }, [sorted, search]);

  const card = {backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow};

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top']} style={styles.root}>
        <View style={styles.top}>
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={12}
            style={[styles.back, card]}
            accessibilityLabel="Volver">
            <IconChevronLeft width={22} height={22} color={colors.primary} />
          </Pressable>
          <View style={styles.titleBox}>
            <Text style={[styles.title, {color: colors.text}]}>Emergencias</Text>
            <Text style={[styles.subtitle, {color: colors.textMuted}]}>
              {locating ? 'Buscando el más cercano…' : coords ? 'Ordenados del más cercano al más lejano' : 'Llama o escribe a un doctor ahora'}
            </Text>
          </View>
          <View style={styles.spacer} />
        </View>

        <View style={[styles.search, card]}>
          <IconSearch width={20} height={20} color={colors.primary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por nombre o zona..."
            placeholderTextColor={colors.placeholder}
            style={[styles.searchInput, {color: colors.text}]}
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
              <IconX width={18} height={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={d => String(d.id)}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Pressable onPress={failed ? load : undefined} style={[styles.card, card]}>
                <Text style={[styles.empty, {color: colors.textMuted}]}>
                  {failed
                    ? 'No se pudo cargar la lista. Toca para reintentar.'
                    : search
                      ? 'Ningún doctor coincide con tu búsqueda.'
                      : 'No hay doctores de emergencia por ahora.'}
                </Text>
              </Pressable>
            }
            renderItem={({item, index}) => (
              <Reveal index={index}>
                <View style={[styles.card, card]}>
                  <View style={styles.row}>
                    {item.photo ? (
                      <Image source={{uri: `data:image/jpeg;base64,${item.photo}`}} style={styles.avatar} />
                    ) : (
                      <View style={[styles.avatar, styles.noPhoto, {backgroundColor: colors.primarySoft}]}>
                        <IconUsers width={26} height={26} color={colors.primary} />
                      </View>
                    )}
                    <View style={styles.info}>
                      <View style={styles.chips}>
                      {item.id === nearestId && (
                        <View style={[styles.chip, {backgroundColor: colors.primary}]}>
                          <Text style={[styles.chipText, {color: '#fff'}]}>Más cercano</Text>
                        </View>
                      )}
                      <View style={[styles.chip, {backgroundColor: colors.danger + '12'}]}>
                        <View style={[styles.chipDot, {backgroundColor: colors.danger}]} />
                        <Text style={[styles.chipText, {color: colors.danger}]}>Emergencias</Text>
                      </View>
                    </View>
                      <Text style={[styles.name, {color: colors.text}]} numberOfLines={2}>
                        {item.firstName} {item.lastName}
                      </Text>
                      {!!item.specialty && (
                        <Text style={[styles.spec, {color: colors.textMuted}]} numberOfLines={2}>
                          {item.specialty}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={[styles.divider, {backgroundColor: colors.border}]} />

                  {!!item.latitude && !!item.longitude && (
                    <MiniMap latitude={item.latitude} longitude={item.longitude} onPress={() => open(mapUrl(item)!, 'No se pudo abrir el mapa.')}>
                      {item.km != null && (
                        <View style={[styles.distance, {backgroundColor: colors.surface}]}>
                          <IconMapPin width={13} height={13} color={colors.primary} />
                          <Text style={[styles.distanceText, {color: colors.text}]}>a {formatDistance(item.km)}</Text>
                        </View>
                      )}
                    </MiniMap>
                  )}
                  {!!mapUrl(item) && (
                    <Pressable
                      onPress={() => open(mapUrl(item)!, item.ubication?.trim() || 'No se pudo abrir el mapa.')}
                      style={({pressed}) => [styles.line, {opacity: pressed ? 0.6 : 1}]}
                      accessibilityRole="link">
                      <IconMapPin width={17} height={17} color={colors.textMuted} />
                      <Text style={[styles.lineText, {color: colors.text}]} numberOfLines={2}>
                        {item.ubication?.trim() || 'Ver en el mapa'}
                      </Text>
                      <Text style={[styles.link, {color: colors.primary}]}>Cómo llegar</Text>
                    </Pressable>
                  )}
                  {!!item.scheduleStart && !!item.scheduleEnd && (
                    <View style={styles.line}>
                      <IconClock width={17} height={17} color={colors.textMuted} />
                      <Text style={[styles.lineText, {color: colors.text}]}>{item.scheduleStart} - {item.scheduleEnd}</Text>
                    </View>
                  )}

                  {digits(item.phone) ? (
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => open(`tel:${digits(item.phone)}`, `Marca el número ${item.phone}.`)}
                        style={({pressed}) => [styles.btn, {backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1}]}>
                        <IconPhone width={17} height={17} color="#fff" />
                        <Text style={styles.btnText}>Llamar</Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          open(
                            `https://wa.me/${whatsappNumber(item.phone)}?text=${encodeURIComponent(MESSAGE)}`,
                            `Escribe por WhatsApp al ${item.phone}.`,
                          )
                        }
                        style={({pressed}) => [styles.btn, styles.whatsapp, {opacity: pressed ? 0.7 : 1}]}>
                        <IconBrandWhatsapp width={17} height={17} color={WA} />
                        <Text style={[styles.btnText, {color: WA}]}>WhatsApp</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Text style={[styles.empty, {color: colors.textMuted, marginTop: 12}]}>Sin número de contacto.</Text>
                  )}
                </View>
              </Reveal>
            )}
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const shadow = {shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3};

const styles = StyleSheet.create({
  root: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10},
  back: {width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', ...shadow},
  spacer: {width: 40},
  titleBox: {flex: 1, alignItems: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 22},
  subtitle: {fontFamily: fonts.regular, fontSize: 12},
  search: {flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginTop: 16, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 16, ...shadow},
  searchInput: {flex: 1, height: 48, fontFamily: fonts.regular, fontSize: 13},
  loader: {marginTop: 40},
  list: {paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24},
  card: {borderWidth: 1, borderRadius: radius.xl, padding: 16, marginBottom: 14, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: {width: 0, height: 2}, elevation: 1},
  empty: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center'},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  avatar: {width: 54, height: 54, borderRadius: 27},
  noPhoto: {alignItems: 'center', justifyContent: 'center'},
  info: {flex: 1},
  chip: {flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3},
  chipDot: {width: 5, height: 5, borderRadius: 3},
  chipText: {fontFamily: fonts.medium, fontSize: 10.5},
  name: {fontFamily: fonts.bold, fontSize: 15.5, lineHeight: 20},
  spec: {fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2},
  chips: {flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 6},
  distance: {position: 'absolute', top: 8, left: 8, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4, elevation: 2},
  distanceText: {fontFamily: fonts.semibold, fontSize: 11},
  divider: {height: StyleSheet.hairlineWidth, marginVertical: 14},
  line: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, marginTop: 4},
  lineText: {flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18},
  link: {fontFamily: fonts.semibold, fontSize: 12.5},
  actions: {flexDirection: 'row', gap: 10, marginTop: 12},
  btn: {flex: 1, height: 40, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7},
  whatsapp: {backgroundColor: WA + '14', borderWidth: 1, borderColor: WA + '66'},
  btnText: {fontFamily: fonts.semibold, fontSize: 13, color: '#fff'},
});
