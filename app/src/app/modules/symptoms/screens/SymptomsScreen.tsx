import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AuthBackground from '../../../shared/components/AuthBackground';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {ISymptom, pictureUri, symptomService} from '../services/SymptomService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconChevronRight, IconDental} from '../../../shared/icons';

export default function SymptomsScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<ISymptom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await symptomService.getAll());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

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
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={s => String(s.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          ListEmptyComponent={
            <Text style={[styles.empty, {color: colors.textMuted}]}>
              {failed ? 'No se pudo cargar. Desliza para reintentar.' : 'No hay síntomas disponibles.'}
            </Text>
          }
          renderItem={({item}) => (
            <Pressable
              onPress={() => open(item)}
              style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              <View style={[styles.photo, {backgroundColor: colors.primarySoft}]}>
                {item.picture ? (
                  <Image source={{uri: pictureUri(item.picture)}} style={styles.photoImg} resizeMode="cover" />
                ) : (
                  <IconDental width={44} height={44} color={colors.primary} />
                )}
                <LinearGradient
                  pointerEvents="none"
                  colors={[colors.surface + '00', colors.surface]}
                  start={{x: 0.55, y: 0}}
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
  list: {paddingVertical: 18},
  empty: {fontFamily: fonts.regular, textAlign: 'center', marginTop: 40},
  card: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, marginBottom: 14, overflow: 'hidden', height: 140, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  photo: {width: '42%', height: '100%', alignItems: 'center', justifyContent: 'center'},
  photoImg: {width: '100%', height: '100%'},
  body: {flex: 1, paddingHorizontal: 12},
  cardTitle: {fontFamily: fonts.bold, fontSize: 15},
  cardSub: {fontFamily: fonts.regular, fontSize: 12, marginTop: 6},
  arrow: {width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 12},
});
