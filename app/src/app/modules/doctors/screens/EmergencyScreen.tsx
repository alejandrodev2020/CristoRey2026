import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Image, Linking, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {doctorService, IDoctor} from '../services/DoctorService';
import AuthBackground from '../../../shared/components/AuthBackground';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {
  IconBrandWhatsapp,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconMapPin,
  IconPhone,
  IconSearch,
  IconUsers,
  IconX,
} from '../../../shared/icons';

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

  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const q = norm(search.trim());
    if (!q) return doctors;
    return doctors.filter(d => norm(`${d.firstName} ${d.lastName} ${d.specialty ?? ''} ${d.ubication ?? ''}`).includes(q));
  }, [doctors, search]);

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
            <Text style={[styles.subtitle, {color: colors.textMuted}]}>Llama o escribe a un doctor ahora</Text>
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
            renderItem={({item}) => (
              <View style={[styles.card, card]}>
                <View style={styles.row}>
                  <View style={[styles.ring, {borderColor: colors.danger}]}>
                    {item.photo ? (
                      <Image source={{uri: `data:image/jpeg;base64,${item.photo}`}} style={styles.avatar} />
                    ) : (
                      <View style={[styles.avatar, styles.noPhoto, {backgroundColor: colors.primarySoft}]}>
                        <IconUsers width={32} height={32} color={colors.primary} />
                      </View>
                    )}
                  </View>
                  <View style={styles.info}>
                    <View style={[styles.chip, {backgroundColor: colors.danger + '1F'}]}>
                      <View style={[styles.chipDot, {backgroundColor: colors.danger}]} />
                      <Text style={[styles.chipText, {color: colors.danger}]}>Emergencias</Text>
                    </View>
                    <Text style={[styles.name, {color: colors.text}]} numberOfLines={2}>
                      {item.firstName} {item.lastName}
                    </Text>
                    {!!item.specialty && (
                      <Text style={[styles.spec, {color: colors.primary}]} numberOfLines={2}>
                        {item.specialty}
                      </Text>
                    )}
                  </View>
                </View>

                {!!mapUrl(item) && (
                  <Pressable
                    onPress={() => open(mapUrl(item)!, item.ubication?.trim() || 'No se pudo abrir el mapa.')}
                    style={[styles.location, {backgroundColor: colors.primarySoft}]}
                    accessibilityRole="link">
                    <IconMapPin width={20} height={20} color={colors.primary} />
                    <View style={styles.info}>
                      {!!item.ubication?.trim() && (
                        <Text style={[styles.address, {color: colors.text}]} numberOfLines={2}>
                          {item.ubication.trim()}
                        </Text>
                      )}
                      <Text style={[styles.locationText, {color: colors.primary}]}>Ver ubicación</Text>
                    </View>
                    <IconChevronRight width={18} height={18} color={colors.primary} />
                  </Pressable>
                )}
                {!!item.scheduleStart && !!item.scheduleEnd && (
                  <View style={styles.detail}>
                    <IconClock width={15} height={15} color={colors.textMuted} />
                    <Text style={[styles.detailText, {color: colors.textMuted}]}>
                      {item.scheduleStart} - {item.scheduleEnd}
                    </Text>
                  </View>
                )}

                <View style={[styles.divider, {backgroundColor: colors.border}]} />

                {digits(item.phone) ? (
                  <View style={styles.actions}>
                    <Pressable
                      onPress={() => open(`tel:${digits(item.phone)}`, `Marca el número ${item.phone}.`)}
                      style={[styles.btn, {backgroundColor: colors.primary}]}>
                      <IconPhone width={20} height={20} color="#fff" />
                      <Text style={styles.btnText}>Llamar</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        open(
                          `https://wa.me/${whatsappNumber(item.phone)}?text=${encodeURIComponent(MESSAGE)}`,
                          `Escribe por WhatsApp al ${item.phone}.`,
                        )
                      }
                      style={[styles.btn, styles.whatsapp]}>
                      <IconBrandWhatsapp width={20} height={20} color="#fff" />
                      <Text style={styles.btnText}>WhatsApp</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text style={[styles.empty, {color: colors.textMuted}]}>Sin número de contacto.</Text>
                )}
              </View>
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
  card: {borderWidth: 1, borderRadius: radius.xl, padding: 16, marginBottom: 14, ...shadow},
  empty: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center'},
  row: {flexDirection: 'row', alignItems: 'center', gap: 14},
  ring: {borderWidth: 2, borderRadius: 40, padding: 3},
  avatar: {width: 66, height: 66, borderRadius: 33},
  noPhoto: {alignItems: 'center', justifyContent: 'center'},
  info: {flex: 1},
  chip: {flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 2, marginBottom: 4},
  chipDot: {width: 6, height: 6, borderRadius: 3},
  chipText: {fontFamily: fonts.semibold, fontSize: 11},
  name: {fontFamily: fonts.bold, fontSize: 16},
  spec: {fontFamily: fonts.medium, fontSize: 12},
  detail: {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10},
  detailText: {flex: 1, fontFamily: fonts.regular, fontSize: 12},
  location: {flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, marginTop: 12},
  address: {fontFamily: fonts.regular, fontSize: 12},
  locationText: {fontFamily: fonts.semibold, fontSize: 13},
  divider: {height: 1, marginVertical: 14},
  actions: {flexDirection: 'row', gap: 10},
  btn: {flex: 1, height: 46, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  whatsapp: {backgroundColor: '#1FA855'},
  btnText: {fontFamily: fonts.semibold, fontSize: 14, color: '#fff'},
});
