import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {CommonActions, useNavigation, useRoute} from '@react-navigation/native';
import WizardHeader from '../components/WizardHeader';
import DoctorCard from '../components/DoctorCard';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconBell, IconCalendar, IconCheck, IconClock, IconHome, IconMapPin, IconUsers} from '../../../shared/icons';

const TIPS = [
  {Icon: IconClock, text: 'Llega 10 minutos antes de tu cita.'},
  {Icon: IconUsers, text: 'No olvides tu documento de identidad.'},
  {Icon: IconCalendar, text: 'Si necesitas reprogramar, hazlo con al menos 2 horas de anticipación.'},
];

const WEEK = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export default function BookConfirmScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const {symptom, doctor, date, time} = useRoute<any>().params;
  const d = new Date(date);
  const isToday = d.toDateString() === new Date().toDateString();
  const pretty = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

  const done = () =>
    navigation.dispatch(CommonActions.reset({index: 0, routes: [{name: 'AppointmentsList'}]}));

  // Deja el flujo de Citas limpio (en la lista) y salta a la pestaña de Inicio.
  const goHome = () => {
    const tabs = navigation.getParent();
    navigation.dispatch(CommonActions.reset({index: 0, routes: [{name: 'AppointmentsList'}]}));
    tabs?.navigate('Inicio');
  };

  const card = {backgroundColor: colors.surface, shadowColor: colors.shadow};

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, {backgroundColor: colors.background}]}>
      <WizardHeader step={4} canGoBack={false} direct={!symptom} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={[styles.check, {backgroundColor: colors.success}]}>
          <IconCheck width={34} height={34} color="#fff" />
        </View>
        <Text style={[styles.title, {color: colors.text}]}>¡Tu cita está agendada!</Text>
        <Text style={[styles.sub, {color: colors.textMuted}]}>El doctor ya fue notificado de tu cita.</Text>

        <View style={styles.block}>
          <DoctorCard doctor={doctor} />
        </View>

        <View style={[styles.details, card]}>
          <Text style={[styles.dTitle, {color: colors.text}]}>Detalles de tu cita</Text>
          <View style={styles.dRow}>
            <View style={styles.dCol}>
              <View style={[styles.dIcon, {backgroundColor: colors.primarySoft}]}>
                <IconCalendar width={20} height={20} color={colors.primary} />
              </View>
              <Text style={[styles.dLabel, {color: colors.textMuted}]}>Fecha</Text>
              <Text style={[styles.dValue, {color: colors.text}]}>{isToday ? 'Hoy' : WEEK[d.getDay()]}</Text>
              <Text style={[styles.dSmall, {color: colors.textMuted}]}>{pretty}</Text>
            </View>
            <View style={[styles.dCol, {borderColor: colors.border, borderLeftWidth: 1, borderRightWidth: 1}]}>
              <View style={[styles.dIcon, {backgroundColor: colors.primarySoft}]}>
                <IconClock width={20} height={20} color={colors.primary} />
              </View>
              <Text style={[styles.dLabel, {color: colors.textMuted}]}>Hora</Text>
              <Text style={[styles.dValue, {color: colors.primary}]}>{time}</Text>
            </View>
            <View style={styles.dCol}>
              <View style={[styles.dIcon, {backgroundColor: colors.primarySoft}]}>
                <IconMapPin width={20} height={20} color={colors.primary} />
              </View>
              <Text style={[styles.dLabel, {color: colors.textMuted}]}>Ubicación</Text>
              <Text style={[styles.dValue, {color: colors.text}]}>Clínica</Text>
            </View>
          </View>
          <View style={[styles.reminder, {backgroundColor: colors.primarySoft}]}>
            <IconBell width={18} height={18} color={colors.primary} />
            <Text style={[styles.reminderText, {color: colors.textMuted}]}>
              Revisa tus citas en la pestaña Citas.
            </Text>
          </View>
        </View>

        <Text style={[styles.tipsTitle, {color: colors.text}]}>¿Qué debes tener en cuenta?</Text>
        <View style={[styles.tips, {backgroundColor: colors.primarySoft}]}>
          {TIPS.map(({Icon, text}) => (
            <View key={text} style={styles.tip}>
              <Icon width={20} height={20} color={colors.primary} />
              <Text style={[styles.tipText, {color: colors.text}]}>{text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        <Pressable
          onPress={goHome}
          style={({pressed}) => [styles.secondary, {backgroundColor: colors.surface, borderColor: colors.primary, transform: [{scale: pressed ? 0.97 : 1}]}]}>
          <IconHome width={20} height={20} color={colors.primary} />
          <Text style={[styles.secondaryText, {color: colors.primary}]}>Ir al inicio</Text>
        </Pressable>
        <Pressable
          onPress={done}
          style={({pressed}) => [styles.primary, {backgroundColor: colors.primary, shadowColor: colors.primary, transform: [{scale: pressed ? 0.97 : 1}]}]}>
          <IconCalendar width={20} height={20} color={colors.onPrimary} />
          <Text style={[styles.ctaText, {color: colors.onPrimary}]}>Ver mis citas</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const shadow = {shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3};

const styles = StyleSheet.create({
  root: {flex: 1, paddingHorizontal: 20},
  content: {alignItems: 'stretch', paddingBottom: 16},
  check: {alignSelf: 'center', width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginTop: 22},
  title: {fontFamily: fonts.bold, fontSize: 24, textAlign: 'center', marginTop: 16},
  sub: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 6},
  block: {marginTop: 20},
  details: {borderRadius: radius.xl, padding: 18, marginTop: 16, ...shadow},
  dTitle: {fontFamily: fonts.bold, fontSize: 16},
  dRow: {flexDirection: 'row', marginTop: 16},
  dCol: {flex: 1, alignItems: 'center', paddingHorizontal: 4},
  dIcon: {width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 8},
  dLabel: {fontFamily: fonts.regular, fontSize: 12},
  dValue: {fontFamily: fonts.bold, fontSize: 14, marginTop: 2, textTransform: 'capitalize'},
  dSmall: {fontFamily: fonts.regular, fontSize: 11, marginTop: 2},
  reminder: {flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, padding: 12, marginTop: 16},
  reminderText: {flex: 1, fontFamily: fonts.regular, fontSize: 12},
  tipsTitle: {fontFamily: fonts.bold, fontSize: 15, marginTop: 24, marginBottom: 10},
  tips: {borderRadius: radius.lg, padding: 14, gap: 12},
  tip: {flexDirection: 'row', alignItems: 'center', gap: 12},
  tipText: {flex: 1, fontFamily: fonts.regular, fontSize: 13},
  actions: {flexDirection: 'row', gap: 12, marginBottom: 6},
  secondary: {flex: 1, height: 54, borderRadius: radius.pill, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
  secondaryText: {fontFamily: fonts.semibold, fontSize: 15},
  primary: {flex: 1.2, height: 54, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 5},
  ctaText: {fontFamily: fonts.semibold, fontSize: 16},
});
