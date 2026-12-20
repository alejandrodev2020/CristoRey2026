import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AuthBackground from '../../../shared/components/AuthBackground';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {ISymptom, symptomService} from '../services/SymptomService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconChevronRight, IconDental, IconSearch, IconX} from '../../../shared/icons';

export default function SymptomsScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<ISymptom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const lastRequest = useRef(0);

  const load = useCallback(async (search: string, refresh = false) => {
    const request = ++lastRequest.current;
    try {
      const found = await symptomService.getAll(50, search, refresh);
      // Una respuesta lenta de un texto anterior no debe pisar la actual.
      if (request !== lastRequest.current) return;
      setItems(found);
      setFailed(false);
    } catch {
      if (request !== lastRequest.current) return;
      setItems([]);
      setFailed(true);
    }
    setLoading(false);
    setSearching(false);
    setRefreshing(false);
  }, []);
  useEffect(() => {
    // Espera a que se deje de escribir antes de consultar.
    const timer = setTimeout(() => load(query), query ? 400 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  const search = (text: string) => {
    if (text.trim() !== query.trim()) setSearching(true);
    setQuery(text);
  };

  const open = (s: ISymptom) => navigation.navigate('SymptomDetail', {symptom: s});

  return (
    <View style={[styles.flex, {backgroundColor: colors.background}]}>
    <AuthBackground />
    <SafeAreaView edges={['top']} style={styles.root}>
      <Text style={[styles.title, {color: colors.text}]}>
        Cuéntanos <Text style={{color: colors.primary}}>qué estás sintiendo</Text>
      </Text>
      <Text style={[styles.sub, {color: colors.textMuted}]}>
        Selecciona el síntoma que más se asemeja a lo que estás experimentando.
      </Text>
      <View style={[styles.search, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
        <IconSearch width={20} height={20} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={search}
          placeholder="Ej: dolor con frío o caliente"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          style={[styles.input, {color: colors.text}]}
        />
        {searching ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : !!query && (
          <Pressable onPress={() => search('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
            <IconX width={18} height={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={s => String(s.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(query, true); }} />}
          ListEmptyComponent={
            <Text style={[styles.empty, {color: colors.textMuted}]}>
              {failed
                ? 'No se pudo cargar. Desliza para reintentar.'
                : query.trim()
                  ? `No encontramos síntomas para "${query.trim()}".`
                  : 'No hay síntomas disponibles.'}
            </Text>
          }
          renderItem={({item}) => (
            <Pressable
              onPress={() => open(item)}
              style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              <View style={[styles.photo, {backgroundColor: colors.primarySoft}]}>
                {item.image ? (
                  <Image source={item.image} style={styles.photoImg} resizeMode="cover" />
                ) : (
                  <IconDental width={56} height={56} color={colors.primary} />
                )}
                <LinearGradient
                  pointerEvents="none"
                  colors={[colors.surface + '00', colors.surface]}
                  start={{x: 0.78, y: 0}}
                  end={{x: 1, y: 0}}
                  style={StyleSheet.absoluteFill}
                />
              </View>
              <View style={styles.body}>
                <Text style={[styles.cardTitle, {color: colors.text}]} numberOfLines={3}>
                  {item.title}
                </Text>
                {!!item.description && (
                  <Text style={[styles.cardSub, {color: colors.textMuted}]} numberOfLines={3}>
                    {item.description}
                  </Text>
                )}
              </View>
              <View style={[styles.arrow, {backgroundColor: colors.primarySoft}]}>
                <IconChevronRight width={18} height={18} color={colors.primary} />
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  root: {flex: 1, paddingHorizontal: 20},
  title: {fontFamily: fonts.bold, fontSize: 22, textAlign: 'center', marginTop: 16},
  sub: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 8, paddingHorizontal: 10},
  loader: {marginTop: 40},
  search: {flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.xl, paddingHorizontal: 16, height: 50, marginTop: 14, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  input: {flex: 1, fontFamily: fonts.regular, fontSize: 14, padding: 0},
  list: {paddingVertical: 14},
  empty: {fontFamily: fonts.regular, textAlign: 'center', marginTop: 40},
  card: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, marginBottom: 14, overflow: 'hidden', height: 190, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  photo: {width: '60%', height: '100%', alignItems: 'center', justifyContent: 'center'},
  photoImg: {width: '100%', height: '100%'},
  body: {flex: 1, paddingLeft: 4, paddingRight: 12, paddingBottom: 30},
  cardTitle: {fontFamily: fonts.bold, fontSize: 15, lineHeight: 20},
  cardSub: {fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, marginTop: 6},
  arrow: {position: 'absolute', right: 12, bottom: 12, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center'},
});
