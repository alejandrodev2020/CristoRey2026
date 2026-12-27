import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import {IconChevronLeft} from '../../../shared/icons';
import {doctorPanelService, IToothRecord} from '../services/DoctorPanelService';
import PatientPhotos from '../components/PatientPhotos';
import PatientRecordPdf from '../components/PatientRecordPdf';
import Odontogram, {conditionOf} from '../components/Odontogram';

const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('es-BO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/La_Paz'}) : '';

/** Historial dental del paciente: último estado de cada pieza y las citas donde se trató. */
export default function DoctorPatientTeethScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const {patientId, name} = useRoute<any>().params as {patientId: number; name?: string};
  const [records, setRecords] = useState<IToothRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    doctorPanelService
      .getPatientTeeth(patientId)
      .then(setRecords)
      .catch(() => {
        setFailed(true);
        setRecords([]);
      });
  }, [patientId]);

  // El servidor devuelve lo más reciente primero: la primera aparición de cada pieza es su estado actual.
  const states = useMemo(() => {
    const map: Record<number, number> = {};
    (records ?? []).forEach(r => {
      if (map[r.toothCode] == null) map[r.toothCode] = r.conditionId;
    });
    return map;
  }, [records]);

  const visible = (records ?? []).filter(r => selected == null || r.toothCode === selected);

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
      <AuthBackground />
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <View style={styles.top}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.back} accessibilityLabel="Volver">
            <IconChevronLeft width={24} height={24} color={colors.text} />
          </Pressable>
          <View style={styles.titleBox}>
            <Text style={[styles.title, {color: colors.text}]}>Historial dental</Text>
            {!!name && <Text style={[styles.subtitle, {color: colors.textMuted}]} numberOfLines={1}>{name}</Text>}
          </View>
          <View style={styles.back} />
        </View>

        {records == null ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              <Odontogram states={states} selected={selected} onSelect={code => setSelected(prev => (prev === code ? null : code))} />
            </View>

            <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              <Text style={[styles.section, styles.photosTitle, {color: colors.textMuted}]}>FOTOS DEL PACIENTE</Text>
              <PatientPhotos patientId={patientId} />
            </View>

            <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              <Text style={[styles.section, styles.photosTitle, {color: colors.textMuted}]}>EXPEDIENTE CLÍNICO</Text>
              <PatientRecordPdf patientId={patientId} />
            </View>

            <Text style={[styles.section, {color: colors.textMuted}]}>
              {selected != null ? `PIEZA ${selected}` : 'TODAS LAS PIEZAS TRATADAS'}
            </Text>

            {visible.length === 0 ? (
              <Text style={[styles.empty, {color: colors.textMuted}]}>
                {failed
                  ? 'No se pudo cargar el historial.'
                  : selected != null
                    ? 'Esta pieza no tiene registros.'
                    : 'Aún no se registraron dientes en las citas de este paciente.'}
              </Text>
            ) : (
              visible.map(r => {
                const c = conditionOf(r.conditionId);
                return (
                  <View key={r.id ?? `${r.clinicalHistoryId}-${r.toothCode}`} style={[styles.row, {backgroundColor: colors.surface, borderColor: colors.border}]}>
                    <View style={[styles.code, {backgroundColor: c?.fill, borderColor: c?.border}]}>
                      <Text style={[styles.codeText, {color: c?.text}]}>{r.toothCode}</Text>
                    </View>
                    <View style={styles.info}>
                      <Text style={[styles.rowTitle, {color: colors.text}]}>
                        {[c?.label, r.procedure].filter(Boolean).join(' · ')}
                      </Text>
                      <Text style={[styles.rowMeta, {color: colors.textMuted}]}>
                        {[fmtDate(r.dateQuery), r.surface, r.motive].filter(Boolean).join(' · ')}
                      </Text>
                      {!!r.notes && <Text style={[styles.rowMeta, {color: colors.textMuted}]}>{r.notes}</Text>}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10},
  back: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  titleBox: {flex: 1, alignItems: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 18},
  subtitle: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
  loader: {marginTop: 40},
  content: {padding: 16, gap: 10, paddingBottom: 32},
  card: {borderRadius: radius.lg, padding: 16, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  section: {fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 0.8, marginTop: 8},
  photosTitle: {marginTop: 0},
  empty: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 12},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.lg, borderWidth: 1, padding: 12},
  code: {width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center'},
  codeText: {fontFamily: fonts.bold, fontSize: 12},
  info: {flex: 1},
  rowTitle: {fontFamily: fonts.semibold, fontSize: 14},
  rowMeta: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
});
