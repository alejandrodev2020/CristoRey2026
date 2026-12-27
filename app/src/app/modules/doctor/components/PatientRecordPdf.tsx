import React, {useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {IconFileTypePdf, IconShare} from '../../../shared/icons';
import {clinicalRecordPdfService} from '../services/ClinicalRecordPdfService';

/** Expediente del paciente en PDF: lo abre en el teléfono o lo comparte. */
export default function PatientRecordPdf({patientId}: {patientId: number}) {
  const {colors} = useTheme();
  const [loading, setLoading] = useState(false);

  const run = async (handle: (path: string) => Promise<void>) => {
    setLoading(true);
    try {
      await handle(await clinicalRecordPdfService.download(patientId));
    } catch (e: any) {
      Alert.alert('Expediente no disponible', e?.message ?? 'Inténtalo de nuevo.', undefined, {variant: 'danger'});
    } finally {
      setLoading(false);
    }
  };

  const action = (Icon: typeof IconShare, label: string, handle: (path: string) => Promise<void>) => (
    <Pressable
      onPress={() => run(handle)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({pressed}) => [styles.action, {backgroundColor: colors.primarySoft, opacity: pressed ? 0.7 : 1}]}>
      <Icon width={18} height={18} color={colors.primary} />
      <Text style={[styles.text, {color: colors.primary}]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.row}>
      {loading ? (
        <>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.text, {color: colors.textMuted}]}>Generando PDF…</Text>
        </>
      ) : (
        <>
          {action(IconFileTypePdf, 'Ver PDF', path => clinicalRecordPdfService.view(path))}
          {action(IconShare, 'Compartir', path => clinicalRecordPdfService.share(path))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 44, marginTop: 12},
  action: {flex: 1, height: 44, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  text: {fontFamily: fonts.semibold, fontSize: 12},
});
