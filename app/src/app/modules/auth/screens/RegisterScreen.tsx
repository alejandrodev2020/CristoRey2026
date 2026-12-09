import React, {useMemo, useState} from 'react';
import {showMessage} from 'react-native-flash-message';
import {Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '../routes/AuthRoutes';
import {registerService} from '../services/RegisterService';
import {CITIES, DEPARTMENTS} from '../data/locations';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {AppTheme} from '../../../core/themes/colors';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import AppInput from '../../../shared/components/AppInput';
import AppButton from '../../../shared/components/AppButton';
import SelectField from '../../../shared/components/SelectField';
import {IconArrowRight, IconDental, IconLock, IconUsers} from '../../../shared/icons';

const team = require('../../../../assets/images/tooth.png');

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({navigation}: Props) {
  const theme = useTheme();
  const {colors} = theme;
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [ci, setCi] = useState('');
  const [phone, setPhone] = useState('');
  const [departamentId, setDepartamentId] = useState<number | null>(1);
  const [cityId, setCityId] = useState<number | null>(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!firstName.trim() || !ci.trim() || !phone.trim()) {
      setError('Completa nombres, C.I. y teléfono.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await registerService.register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ci: ci.trim(),
        phone: phone.trim(),
        departamentId: departamentId ?? 1,
        cityId: cityId ?? 2,
      });
      navigation.goBack();
      showMessage({
        message: '¡Registro Exitoso!',
        description: 'El paciente ha sido creado correctamente.',
        type: 'success',
      });
    } catch (e: any) {
      setError(getFriendlyError(e, 'No se pudo registrar el paciente.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <AuthBackground />
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Nuevo Paciente</Text>
            <Text style={styles.subtitle}>Completa la información personal</Text>

            <View style={styles.form}>
              <AppInput label="Nombres *" icon={IconUsers} placeholder="Ej. Carla" value={firstName} onChangeText={setFirstName}
                inputProps={{autoCapitalize: 'words', returnKeyType: 'next'}} />
              <View style={styles.gap} />
              <AppInput label="Apellidos" icon={IconUsers} placeholder="Ej. Perez" value={lastName} onChangeText={setLastName}
                inputProps={{autoCapitalize: 'words', returnKeyType: 'next'}} />
              <View style={styles.gap} />
              <View style={styles.row}>
                <View style={styles.half}>
                  <AppInput label="C.I. *" icon={IconUsers} placeholder="12312" value={ci} onChangeText={setCi}
                    inputProps={{keyboardType: 'number-pad'}} />
                </View>
                <View style={styles.half}>
                  <AppInput label="Teléfono *" icon={IconUsers} placeholder="70000000" value={phone} onChangeText={setPhone}
                    inputProps={{keyboardType: 'phone-pad'}} />
                </View>
              </View>
              <View style={styles.gap} />
              <SelectField label="Departamento" icon={IconUsers} title="Seleccionar departamento"
                options={DEPARTMENTS} value={departamentId} onChange={setDepartamentId} />
              <View style={styles.gap} />
              <SelectField label="Ciudad" icon={IconUsers} title="Seleccionar ciudad"
                options={CITIES} value={cityId} onChange={setCityId} />

              <View style={[styles.privacy, {backgroundColor: colors.primarySoft, borderColor: colors.border}]}>
                <View style={[styles.privacyIcon, {backgroundColor: colors.surface}]}>
                  <IconUsers width={24} height={24} color={colors.primary} />
                </View>
                <View style={styles.privacyText}>
                  <Text style={styles.privacyTitle}>Tus datos están protegidos</Text>
                  <Text style={styles.privacySub}>Solo se usarán para brindarte una mejor atención.</Text>
                </View>
                <IconLock width={24} height={24} color={colors.textMuted} />
              </View>

              {!!error && <Text style={styles.error}>{error}</Text>}

              <View style={styles.submit}>
                <AppButton label="Registrar Paciente" icon={IconArrowRight} loading={loading} onPress={submit} />
              </View>
              <Pressable onPress={() => navigation.goBack()} style={styles.cancel} accessibilityRole="button">
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <View style={styles.cardText}>
                <View style={styles.cardIcon}>
                  <IconDental width={26} height={26} color={colors.primary} />
                </View>
                <Text style={styles.cardTitle}>Tu salud bucal es nuestra prioridad</Text>
                <Text style={styles.cardSub}>Profesionales verificados · Atención segura · Tecnología moderna</Text>
              </View>
              <Image source={team} style={styles.cardImage} resizeMode="contain" />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const createStyles = ({colors}: AppTheme) =>
  StyleSheet.create({
    root: {flex: 1, backgroundColor: colors.background},
    flex: {flex: 1},
    content: {paddingHorizontal: 22, paddingTop: 28, paddingBottom: 32},
    title: {textAlign: 'center', fontFamily: fonts.bold, fontSize: 26, color: colors.text, includeFontPadding: false},
    subtitle: {marginTop: 6, textAlign: 'center', fontFamily: fonts.regular, fontSize: fontSizes.subtitle, color: colors.textMuted},
    form: {
      marginTop: 22,
      borderRadius: radius.xl,
      padding: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: {width: 0, height: 6},
      shadowOpacity: 0.08,
      shadowRadius: 16,
      elevation: 3,
    },
    gap: {height: 14},
    row: {flexDirection: 'row', gap: 12},
    half: {flex: 1},
    privacy: {marginTop: 18, flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, borderWidth: 1, padding: 12},
    privacyIcon: {width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center'},
    privacyText: {flex: 1, marginHorizontal: 12},
    privacyTitle: {fontFamily: fonts.semibold, fontSize: fontSizes.body, color: colors.text},
    privacySub: {marginTop: 2, fontFamily: fonts.regular, fontSize: fontSizes.small, color: colors.textMuted},
    error: {marginTop: 12, fontFamily: fonts.medium, fontSize: fontSizes.small, color: colors.danger},
    submit: {marginTop: 18},
    cancel: {marginTop: 14, alignItems: 'center', paddingVertical: 4},
    cancelText: {fontFamily: fonts.semibold, fontSize: fontSizes.body, color: colors.primary},
    card: {
      marginTop: 22,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: radius.lg,
      padding: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardText: {flex: 1, paddingRight: 8},
    cardIcon: {width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft},
    cardTitle: {marginTop: 12, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.text},
    cardSub: {marginTop: 6, fontFamily: fonts.regular, fontSize: fontSizes.small, lineHeight: 18, color: colors.textMuted},
    cardImage: {width: 84, height: 84},
  });
