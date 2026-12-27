import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ImagePickerResponse, launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {IconCamera, IconPhoto, IconTrash, IconX} from '../../../shared/icons';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {clinicalPhotoService, IClinicalFile, IPhotoSource} from '../services/ClinicalPhotoService';

const MAX_PER_PICK = 5;
// Suficiente para ver detalle clínico sin subir los 10+ MB originales de la cámara.
const PICK_OPTIONS = {mediaType: 'photo', maxWidth: 1600, maxHeight: 1600, quality: 0.8} as const;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-BO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/La_Paz'});

function ClinicalImage({file, size, style, resizeMode}: {file: IClinicalFile; size?: number; style: any; resizeMode: 'cover' | 'contain'}) {
  const [source, setSource] = useState<IPhotoSource | null>(null);
  useEffect(() => {
    let active = true;
    clinicalPhotoService.getSource(file, size).then(s => active && setSource(s));
    return () => {
      active = false;
    };
  }, [file, size]);
  return source ? <Image source={source} style={style} resizeMode={resizeMode} /> : <View style={style} />;
}

interface Props {
  patientId: number;
  /** Cita a la que pertenecen. Sin ella se muestran todas las fotos del paciente. */
  clinicalHistoryId?: number;
  editable?: boolean;
}

/** Fotos clínicas: el doctor las toma o elige de la galería, las amplía y las elimina. */
export default function PatientPhotos({patientId, clinicalHistoryId, editable = true}: Props) {
  const {colors} = useTheme();
  const [photos, setPhotos] = useState<IClinicalFile[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [open, setOpen] = useState<IClinicalFile | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    setPhotos(null);
    try {
      setPhotos(await clinicalPhotoService.getPhotos(patientId, clinicalHistoryId));
    } catch {
      setFailed(true);
      setPhotos([]);
    }
  }, [patientId, clinicalHistoryId]);

  useEffect(() => {
    load();
  }, [load]);

  const pick = async (launch: () => Promise<ImagePickerResponse>) => {
    try {
      const res = await launch();
      if (res.didCancel) return;
      if (res.errorCode) {
        const message =
          res.errorCode === 'permission'
            ? 'Permite el acceso a la cámara y las fotos en los ajustes del teléfono.'
            : 'La cámara o la galería no está disponible en este teléfono.';
        Alert.alert('No se pudo abrir', message, undefined, {variant: 'danger'});
        return;
      }
      const assets = (res.assets ?? []).filter(a => a.uri);
      if (!assets.length) return;
      setProgress('Subiendo foto…');
      const recordId = await clinicalPhotoService.ensureRecord(patientId);
      for (let i = 0; i < assets.length; i++) {
        const a = assets[i];
        if (assets.length > 1) setProgress(`Subiendo foto ${i + 1} de ${assets.length}…`);
        const saved = await clinicalPhotoService.uploadPhoto(
          recordId,
          {uri: a.uri!, name: a.fileName ?? `foto-${Date.now()}.jpg`, type: a.type ?? 'image/jpeg'},
          clinicalHistoryId,
        );
        // Cada foto aparece al terminar: si una falla, las anteriores ya quedaron guardadas.
        setPhotos(prev => [saved, ...(prev ?? [])]);
      }
    } catch (e) {
      Alert.alert('No se pudo subir la foto', getFriendlyError(e), undefined, {variant: 'danger'});
    } finally {
      setProgress(null);
    }
  };

  const remove = async (file: IClinicalFile) => {
    setProgress('Eliminando foto…');
    try {
      await clinicalPhotoService.deletePhoto(file);
      setPhotos(prev => (prev ?? []).filter(p => p.id !== file.id));
    } catch (e) {
      Alert.alert('No se pudo eliminar', getFriendlyError(e), undefined, {variant: 'danger'});
    } finally {
      setProgress(null);
    }
  };

  const confirmRemove = (file: IClinicalFile) => {
    setOpen(null);
    Alert.alert('Eliminar foto', '¿Eliminar esta foto del expediente? No se puede deshacer.', [
      {text: 'Volver', style: 'cancel'},
      {text: 'Eliminar', style: 'destructive', onPress: () => remove(file)},
    ]);
  };

  const action = (Icon: typeof IconCamera, label: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({pressed}) => [styles.action, {backgroundColor: colors.primarySoft, opacity: pressed ? 0.7 : 1}]}>
      <Icon width={18} height={18} color={colors.primary} />
      <Text style={[styles.actionText, {color: colors.primary}]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      {photos == null ? (
        <ActivityIndicator color={colors.primary} />
      ) : failed ? (
        <Pressable onPress={load} accessibilityRole="button">
          <Text style={[styles.hint, {color: colors.textMuted}]}>No se pudieron cargar las fotos. Toca para reintentar.</Text>
        </Pressable>
      ) : photos.length === 0 ? (
        <Text style={[styles.hint, {color: colors.textMuted}]}>Aún no hay fotos.</Text>
      ) : (
        <View style={styles.grid}>
          {photos.map(p => (
            <Pressable key={p.id} onPress={() => setOpen(p)} accessibilityRole="imagebutton" accessibilityLabel={`Foto del ${fmtDate(p.createdAt)}`}>
              <ClinicalImage file={p} size={300} resizeMode="cover" style={[styles.thumb, {backgroundColor: colors.surfaceMuted}]} />
              {!clinicalHistoryId && <Text style={[styles.date, {color: colors.textMuted}]}>{fmtDate(p.createdAt)}</Text>}
            </Pressable>
          ))}
        </View>
      )}

      {progress ? (
        <View style={styles.progress}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.hint, {color: colors.textMuted}]}>{progress}</Text>
        </View>
      ) : (
        editable &&
        photos != null &&
        !failed && (
          <View style={styles.actions}>
            {action(IconCamera, 'Tomar foto', () => pick(() => launchCamera(PICK_OPTIONS)))}
            {action(IconPhoto, 'Galería', () => pick(() => launchImageLibrary({...PICK_OPTIONS, selectionLimit: MAX_PER_PICK})))}
          </View>
        )
      )}

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <View style={styles.viewer}>
          {open && <ClinicalImage file={open} resizeMode="contain" style={StyleSheet.absoluteFill} />}
          <SafeAreaView edges={['top']} style={styles.viewerBar}>
            <Pressable onPress={() => setOpen(null)} style={styles.viewerBtn} accessibilityLabel="Cerrar">
              <IconX width={24} height={24} color="#FFFFFF" />
            </Pressable>
            {editable && open && (
              <Pressable onPress={() => confirmRemove(open)} style={styles.viewerBtn} accessibilityLabel="Eliminar foto">
                <IconTrash width={24} height={24} color="#FFFFFF" />
              </Pressable>
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {marginTop: 12, gap: 12},
  hint: {fontFamily: fonts.regular, fontSize: 12, textAlign: 'center'},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  thumb: {width: 88, height: 88, borderRadius: radius.md},
  date: {fontFamily: fonts.regular, fontSize: 10, textAlign: 'center', marginTop: 4},
  actions: {flexDirection: 'row', gap: 10},
  action: {flex: 1, height: 44, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  actionText: {fontFamily: fonts.semibold, fontSize: 12},
  progress: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 44},
  viewer: {flex: 1, backgroundColor: '#000000'},
  viewerBar: {flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12},
  viewerBtn: {width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)'},
});
