import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import {ISymptom, ISymptomItem, pictureUri, symptomService} from '../services/SymptomService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import ImageCarousel from '../../../shared/components/ImageCarousel';
import RichInfo from '../components/RichInfo';
import {IconDental} from '../../../shared/icons';

export type InfoKind = 'diagnostic' | 'treatment';

const TITLES: Record<InfoKind, string> = {diagnostic: 'Diagnóstico', treatment: 'Tratamiento'};

/**
 * Pantalla reutilizable de Diagnóstico y Tratamiento. Todo viene del backend:
 * - el carrusel muestra las fotos de todos los registros (solo cambia la imagen),
 * - el texto es siempre el del primero.
 */
export default function SymptomInfoScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const {symptom, kind = 'diagnostic'} = useRoute<any>().params as {symptom: ISymptom; kind?: InfoKind};
  const [items, setItems] = useState<ISymptomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoading(true);
    const request = kind === 'diagnostic' ? symptomService.getDiagnostics(symptom.id) : symptomService.getTreatments(symptom.id);
    request
      .then(list => setItems(list.filter(x => (x as any).isActive !== false)))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [symptom.id, kind]);

  const first = items[0];
  const images = items.filter(i => !!i.picture).map(i => pictureUri(i.picture)!) as string[];
  const gallery = images.length ? images : symptom.picture ? [pictureUri(symptom.picture)!] : [];

  const next = () => {
    if (kind === 'diagnostic') navigation.push('SymptomDetail', {symptom, kind: 'treatment'});
    else navigation.navigate('Citas', {screen: 'BookDoctor', params: {symptom}, initial: false});
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, {backgroundColor: colors.background}]}>
      <View style={styles.head}>
        <Text style={[styles.title, {color: colors.text}]}>{TITLES[kind]}</Text>
        <Text style={[styles.subtitle, {color: colors.primary}]}>{symptom.title.toUpperCase()}</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <ImageCarousel images={gallery} fallback={<IconDental width={56} height={56} color={colors.primary} />} />
          <Text style={[styles.heading, {color: colors.text}]}>QUÉ DEBERÍAS HACER</Text>
          {first ? (
            <RichInfo text={first.description} />
          ) : (
            <Text style={[styles.empty, {color: colors.textMuted}]}>
              {failed ? 'No se pudo cargar la información. Inténtalo de nuevo.' : 'Aún no hay información disponible.'}
            </Text>
          )}
        </ScrollView>
      )}

      <View style={styles.footer} pointerEvents="box-none">
        <Pressable onPress={next} style={[styles.button, {backgroundColor: colors.primary, shadowColor: colors.primary}]}>
          <Text style={[styles.buttonText, {color: colors.onPrimary}]}>Continuar</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  head: {alignItems: 'center', paddingTop: 12, paddingBottom: 12},
  title: {fontFamily: fonts.bold, fontSize: 18},
  subtitle: {fontFamily: fonts.medium, fontSize: 11, letterSpacing: 0.6, marginTop: 2},
  loader: {marginTop: 40},
  content: {paddingHorizontal: 20, paddingBottom: 110},
  heading: {fontFamily: fonts.bold, fontSize: 16, textAlign: 'center', marginTop: 18, marginBottom: 12},
  empty: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 10},
  footer: {position: 'absolute', left: 20, right: 20, bottom: 24},
  button: {height: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 5},
  buttonText: {fontFamily: fonts.bold, fontSize: 16},
});
