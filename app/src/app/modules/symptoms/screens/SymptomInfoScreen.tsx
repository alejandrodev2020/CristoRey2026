import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import {ISymptom, ISymptomItem, Picture, symptomService} from '../services/SymptomService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import ImageCarousel from '../../../shared/components/ImageCarousel';
import RichInfo from '../components/RichInfo';
import {IconDental} from '../../../shared/icons';

export type InfoKind = 'diagnostic' | 'treatment';

const STEPS = ['Diagnóstico', 'Tratamiento', 'Agendar'];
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
  const images = items.flatMap(i => (i.image ? [i.image] : []));
  const gallery: Picture[] = images.length ? images : symptom.image ? [symptom.image] : [];

  const next = () => {
    if (kind === 'diagnostic') navigation.push('SymptomDetail', {symptom, kind: 'treatment'});
    else navigation.navigate('Citas', {screen: 'BookDoctor', params: {symptom}, initial: false});
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, {backgroundColor: colors.background}]}>
      <View style={styles.head}>
        <View style={styles.steps}>
          {STEPS.map((label, i) => {
            const active = i === (kind === 'diagnostic' ? 0 : 1);
            const done = i < (kind === 'diagnostic' ? 0 : 1);
            return (
              <React.Fragment key={label}>
                {i > 0 && <View style={[styles.stepLine, {backgroundColor: done || active ? colors.primary : colors.border}]} />}
                <View style={styles.step}>
                  <View style={[styles.stepDot, {backgroundColor: active || done ? colors.primary : colors.border}, active && styles.stepDotActive]} />
                  <Text style={[styles.stepText, {color: active ? colors.primary : colors.textMuted}, active && {fontFamily: fonts.bold}]}>{label}</Text>
                </View>
              </React.Fragment>
            );
          })}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View>
            <ImageCarousel images={gallery} height={250} fallback={<IconDental width={56} height={56} color={colors.primary} />} />
            <View style={styles.scrim} pointerEvents="none">
              <View style={[styles.kind, {backgroundColor: colors.primary}]}>
                <Text style={[styles.kindText, {color: colors.onPrimary}]}>{TITLES[kind].toUpperCase()}</Text>
              </View>
              <Text style={styles.heroTitle} numberOfLines={2}>{symptom.title}</Text>
            </View>
          </View>
          <View style={styles.headingRow}>
            <View style={[styles.headingBar, {backgroundColor: colors.primary}]} />
            <Text style={[styles.heading, {color: colors.text}]}>Qué deberías hacer</Text>
          </View>
          {first ? (
            <RichInfo text={first.description} />
          ) : (
            <Text style={[styles.empty, {color: colors.textMuted}]}>
              {failed ? 'No se pudo cargar la información. Inténtalo de nuevo.' : 'Aún no hay información disponible.'}
            </Text>
          )}
        </ScrollView>
      )}

      <View style={[styles.footer, {backgroundColor: colors.background, borderTopColor: colors.border}]}>
        <Pressable onPress={next} style={[styles.button, {backgroundColor: colors.primary, shadowColor: colors.primary}]}>
          <Text style={[styles.buttonText, {color: colors.onPrimary}]}>{kind === 'diagnostic' ? 'Ver tratamiento' : 'Agendar mi cita'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  head: {paddingTop: 12, paddingBottom: 12, paddingHorizontal: 20},
  title: {fontFamily: fonts.bold, fontSize: 20},
  scrim: {position: 'absolute', left: 0, right: 0, top: 0, height: 250, borderRadius: radius.xl, justifyContent: 'flex-end', padding: 16, backgroundColor: 'rgba(8,20,48,0.28)'},
  kind: {alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8},
  kindText: {fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1},
  heroTitle: {fontFamily: fonts.bold, fontSize: 24, lineHeight: 29, color: '#fff', textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6, textShadowOffset: {width: 0, height: 1}},
  chip: {borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4, marginTop: 6, maxWidth: '100%'},
  subtitle: {fontFamily: fonts.semibold, fontSize: 10.5, letterSpacing: 0.8},
  steps: {flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch'},
  step: {alignItems: 'center', gap: 5},
  stepDot: {width: 10, height: 10, borderRadius: 5},
  stepDotActive: {width: 14, height: 14, borderRadius: 7},
  stepText: {fontFamily: fonts.medium, fontSize: 10.5},
  stepLine: {flex: 1, height: 2, borderRadius: 1, marginHorizontal: 6, marginBottom: 16},
  loader: {marginTop: 40},
  content: {paddingHorizontal: 20, paddingTop: 4, paddingBottom: 28},
  headingRow: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22, marginBottom: 6},
  headingBar: {width: 4, height: 20, borderRadius: 2},
  heading: {fontFamily: fonts.bold, fontSize: 18},
  empty: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 10},
  footer: {paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderTopWidth: StyleSheet.hairlineWidth},
  button: {height: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 5},
  buttonText: {fontFamily: fonts.bold, fontSize: 16},
});
