import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import {ISymptom, ISymptomItem, pictureUri, symptomService} from '../services/SymptomService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';

function Section({title, items}: {title: string; items: ISymptomItem[]}) {
  const {colors} = useTheme();
  if (items.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, {color: colors.text}]}>{title}</Text>
      {items.map(i => (
        <View key={i.id} style={[styles.item, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
          {!!i.picture && <Image source={{uri: pictureUri(i.picture)}} style={styles.itemImg} />}
          <View style={styles.itemBody}>
            <Text style={[styles.itemTitle, {color: colors.text}]}>{i.title}</Text>
            {!!i.description && <Text style={[styles.itemDesc, {color: colors.textMuted}]}>{i.description}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function SymptomDetailScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const {symptom} = useRoute<any>().params as {symptom: ISymptom};
  const [diagnostics, setDiagnostics] = useState<ISymptomItem[]>([]);
  const [treatments, setTreatments] = useState<ISymptomItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([symptomService.getDiagnostics(symptom.id), symptomService.getTreatments(symptom.id)])
      .then(([d, t]) => {
        setDiagnostics(d.filter(x => (x as any).isActive !== false));
        setTreatments(t.filter(x => (x as any).isActive !== false));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [symptom.id]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, {backgroundColor: colors.background}]}>
      <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
        <Text style={[styles.back, {color: colors.primary}]}>‹ Volver</Text>
      </Pressable>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {!!symptom.picture && <Image source={{uri: pictureUri(symptom.picture)}} style={styles.hero} resizeMode="cover" />}
        <Text style={[styles.title, {color: colors.text}]}>{symptom.title}</Text>
        {!!symptom.description && <Text style={[styles.desc, {color: colors.textMuted}]}>{symptom.description}</Text>}
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <>
            <Section title="Posibles diagnósticos" items={diagnostics} />
            <Section title="Tratamientos" items={treatments} />
          </>
        )}
      </ScrollView>
      <Pressable
        onPress={() => navigation.navigate('Citas', {screen: 'BookDoctor', params: {symptom}, initial: false})}
        style={[styles.cta, {backgroundColor: colors.primary}]}>
        <Text style={[styles.ctaText, {color: colors.onPrimary}]}>Agendar cita</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, paddingHorizontal: 20},
  back: {fontFamily: fonts.semibold, fontSize: 15, marginTop: 12},
  content: {paddingVertical: 14},
  hero: {width: '100%', height: 200, borderRadius: radius.xl},
  title: {fontFamily: fonts.bold, fontSize: 22, marginTop: 16},
  desc: {fontFamily: fonts.regular, fontSize: 14, marginTop: 6},
  loader: {marginTop: 30},
  section: {marginTop: 22},
  sectionTitle: {fontFamily: fonts.bold, fontSize: 17, marginBottom: 10},
  item: {flexDirection: 'row', borderRadius: radius.lg, padding: 12, marginBottom: 10, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  itemImg: {width: 64, height: 64, borderRadius: radius.md, marginRight: 12},
  itemBody: {flex: 1},
  itemTitle: {fontFamily: fonts.semibold, fontSize: 14},
  itemDesc: {fontFamily: fonts.regular, fontSize: 12, marginTop: 3},
  cta: {height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: 8},
  ctaText: {fontFamily: fonts.semibold, fontSize: 16},
});
