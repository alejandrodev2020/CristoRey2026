import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import {showMessage} from 'react-native-flash-message';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import SelectField from '../../../shared/components/SelectField';
import {CITIES, DEPARTMENTS} from '../../auth/data/locations';
import {doctorPanelService} from '../services/DoctorPanelService';
import {IconChevronLeft} from '../../../shared/icons';

export default function DoctorCreatePatientScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const fromBooking = !!useRoute<any>().params?.fromBooking;
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [ci, setCi] = useState('');
  const [nit, setNit] = useState('');
  const [departamentId, setDepartamentId] = useState<number | null>(1);
  const [cityId, setCityId] = useState<number | null>(2);
  const [genderId, setGenderId] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!firstName.trim() || !phone.trim()) {
      setError('Completa nombres y celular.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const me = await doctorPanelService.getProfile().catch(() => null);
      await doctorPanelService.createPatient({
        firstName,
        lastName,
        phone,
        ci: ci || phone,
        nit,
        departamentId: departamentId ?? 1,
        cityId: cityId ?? 2,
        genderId,
        doctorId: me?.id,
      });
      if (fromBooking) navigation.goBack();
      else navigation.navigate('DoctorPatients');
      showMessage({message: '¡Registro Exitoso!', description: 'El paciente ha sido creado correctamente.', type: 'success'});
    } catch (e) {
      setError(getFriendlyError(e, 'No se pudo guardar el paciente.'));
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, value: string, set: (t: string) => void, placeholder: string, props?: TextInputProps) => (
    <View style={styles.group}>
      <Text style={[styles.label, {color: colors.text}]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={set}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        selectionColor={colors.primary}
        style={[styles.input, {color: colors.text, backgroundColor: colors.surface, borderColor: colors.border}]}
        {...props}
      />
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, {backgroundColor: colors.background}]}>
      <View style={styles.top}>
        <Pressable onPress={() => navigation.goBack()} accessibilityLabel="Volver" style={[styles.back, {backgroundColor: colors.surface, borderColor: colors.border}]}>
          <IconChevronLeft width={22} height={22} color={colors.text} />
        </Pressable>
        <View style={styles.titleBox}>
          <Text style={[styles.title, {color: colors.text}]}>Crear paciente</Text>
          <Text style={[styles.subtitle, {color: colors.textMuted}]}>Nuevo registro</Text>
        </View>
        <View style={styles.back} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={[styles.section, {color: colors.text}]}>Información personal</Text>
          {field('Nombres *', firstName, setFirstName, 'Nombres', {autoCapitalize: 'words'})}
          {field('Apellidos', lastName, setLastName, 'Apellidos', {autoCapitalize: 'words'})}
          {field('Celular *', phone, setPhone, 'Número de celular', {keyboardType: 'phone-pad'})}
          {field('Carnet de identidad', ci, setCi, 'Carnet', {keyboardType: 'number-pad'})}
          {field('NIT', nit, setNit, 'NIT', {keyboardType: 'number-pad'})}

          <Text style={[styles.section, styles.sectionGap, {color: colors.text}]}>Ubicación y género</Text>
          <View style={styles.group}>
            <SelectField label="Departamento" title="Seleccionar departamento" options={DEPARTMENTS} value={departamentId} onChange={setDepartamentId} />
          </View>
          <View style={styles.group}>
            <SelectField label="Ciudad" title="Seleccionar ciudad" options={CITIES} value={cityId} onChange={setCityId} />
          </View>
          <View style={styles.group}>
            <Text style={[styles.label, {color: colors.text}]}>Género</Text>
            <View style={styles.genders}>
              {[{id: 1, name: 'Hombre'}, {id: 2, name: 'Mujer'}].map(g => {
                const on = genderId === g.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => setGenderId(g.id)}
                    style={[styles.gender, {backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border}]}>
                    <Text style={[styles.genderText, {color: on ? colors.onPrimary : colors.text}]}>{g.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {!!error && <Text style={[styles.error, {color: colors.danger}]}>{error}</Text>}
        </ScrollView>

        <View style={[styles.footer, {backgroundColor: colors.background, borderTopColor: colors.border}]}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.cancel, {backgroundColor: colors.surface, borderColor: colors.border}]}>
            <Text style={[styles.footerText, {color: colors.text}]}>Cancelar</Text>
          </Pressable>
          <Pressable disabled={saving} onPress={save} style={[styles.save, {backgroundColor: colors.primary, opacity: saving ? 0.7 : 1}]}>
            <Text style={[styles.footerText, {color: colors.onPrimary}]}>{saving ? 'Guardando…' : 'Guardar paciente'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  top: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8},
  back: {width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center'},
  titleBox: {flex: 1, alignItems: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 18},
  subtitle: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
  content: {paddingHorizontal: 18, paddingTop: 12, paddingBottom: 24},
  section: {fontFamily: fonts.bold, fontSize: 16, marginBottom: 14},
  sectionGap: {marginTop: 12},
  group: {marginBottom: 14},
  label: {fontFamily: fonts.semibold, fontSize: 12, marginBottom: 8},
  input: {height: 50, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 14},
  genders: {flexDirection: 'row', gap: 12},
  gender: {flex: 1, height: 46, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  genderText: {fontFamily: fonts.semibold, fontSize: 14},
  error: {fontFamily: fonts.medium, fontSize: 13, marginTop: 4},
  footer: {flexDirection: 'row', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth},
  cancel: {flex: 1, height: 48, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  save: {flex: 1.4, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center'},
  footerText: {fontFamily: fonts.bold, fontSize: 14},
});
