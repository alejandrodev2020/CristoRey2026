import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {useNavigation} from '@react-navigation/native';
import {authService} from '../../auth/services/AuthService';
import {ISymptom, symptomService} from "../../symptoms/services/SymptomService";
import {doctorService, IDoctor} from '../../doctors/services/DoctorService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import AuthBackground from '../../../shared/components/AuthBackground';
import Logo from '../../../shared/components/Logo';
import {
  IconBell,
  IconChevronRight,
  IconCalendar,
  IconClock,
  IconDental,
  IconUsers,
  IconSnowflake,
  IconDroplet,
  IconToothOff,
} from '../../../shared/icons';

const heroPatient = require('../../../../assets/images/hero-patient.png');
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Chips fijos de "Cuéntanos qué sientes" (como en la app original). */
const QUICK = [
  {title: 'Me duele', icon: IconDental},
  {title: 'Sensibilidad al frío/calor', icon: IconSnowflake},
  {title: 'Sangrado de encías', icon: IconDroplet},
  {title: 'Diente roto', icon: IconToothOff},
  {title: 'Dolor al masticar', icon: IconDental},
];
const doctorsTeam = require('../../../../assets/images/tooth.png');

export default function HomeScreen() {
  const {colors, mode} = useTheme();
  const navigation = useNavigation<any>();
  const [name, setName] = useState('');
  const [doctors, setDoctors] = useState<IDoctor[]>([]);
  const [symptoms, setSymptoms] = useState<ISymptom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    symptomService.getAll(8).then(setSymptoms).catch(() => setSymptoms([]));
  }, []);

  useEffect(() => {
    authService.getUser().then(u => setName(u?.firstName?.split(' ')[0] ?? ''));
  }, []);

  const loadDoctors = useCallback(async () => {
    try {
      setDoctors(await doctorService.getActive());
    } catch {
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const goTo = (tab: string) => navigation.navigate(tab);
  /** Abre el síntoma que coincida por nombre; si no existe, la lista de síntomas. */
  const openSymptom = (title: string) => {
    const t = norm(title);
    const found = symptoms.find(x => norm(x.title).includes(t) || t.includes(norm(x.title)));
    if (found) navigation.navigate('Síntomas', {screen: 'SymptomDetail', params: {symptom: found}});
    else goTo('Síntomas');
  };
  const card = {backgroundColor: colors.surface, shadowColor: colors.shadow};
  const dark = mode === 'dark';
  const shortcuts = [
    {title: 'Mis síntomas', sub: 'Cuéntanos cómo te sientes', icon: IconDental, tint: colors.primary, bg: dark ? '#10203F' : '#EAF2FF', border: dark ? '#1B3560' : '#D6E5FD', onPress: () => goTo('Síntomas')},
    {title: 'Agendar cita', sub: 'Elige día, hora y especialidad', icon: IconCalendar, tint: colors.success, bg: dark ? '#0F2A25' : '#E8F8F1', border: dark ? '#1A4A3F' : '#CBEFE0', onPress: () => navigation.navigate('Citas', {screen: 'BookSymptom', initial: false})},
    {title: 'Mis consultas', sub: 'Historial de citas y tratamientos', icon: IconUsers, tint: '#8B5CF6', bg: dark ? '#221B3D' : '#F3EEFF', border: dark ? '#3A2E66' : '#E3D8FB', onPress: () => goTo('Citas')},
  ];

  return (
    <View style={[styles.root, {backgroundColor: colors.background}]}>
    <AuthBackground />
    <SafeAreaView edges={['top']} style={styles.root}>
      <View style={styles.header}>
        <IconUsers width={26} height={26} color={colors.text} />
        <Logo size={34} />
        <Pressable hitSlop={10}>
          <IconBell width={26} height={26} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient
          colors={dark ? [colors.surface, colors.surface] : ['#FFFFFF', '#E6F0FF']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={[styles.hero, {shadowColor: colors.shadow}]}>
          <View style={[styles.badge, {backgroundColor: colors.surface}]}>
            <View style={[styles.dot, {backgroundColor: colors.success}]} />
            <Text style={[styles.badgeText, {color: colors.text}]}>Disponible 24/7</Text>
          </View>
          <View style={styles.heroText}>
            <Text style={[styles.hello, {color: colors.text}]}>Hola, {name} 👋</Text>
            <Text style={[styles.heroTitle, {color: colors.text}]}>¿Te duele</Text>
            <Text style={[styles.heroTitle, {color: colors.primary}]}>algo?</Text>
            <Text style={[styles.heroSub, {color: colors.textMuted}]}>
              Te ayudamos rápido, sin filas y con atención profesional.
            </Text>
          </View>
          <Image source={heroPatient} style={[styles.heroImg, styles.heroImgRight, mode === 'dark' && styles.heroImgDark]} resizeMode="contain" />
        </LinearGradient>

        {/* Emergencia */}
        <Pressable onPress={() => navigation.navigate('Citas', {screen: 'Emergency', initial: false})} style={[styles.emergency, {backgroundColor: colors.danger}]}>
          <View style={styles.emergencyIcon}>
            <IconDental width={24} height={24} color="#fff" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.emergencyTitle}>¿Tienes dolor o una emergencia?</Text>
            <Text style={styles.emergencySub}>Te ayudamos de inmediato</Text>
          </View>
          <View style={styles.emergencyArrow}>
            <IconChevronRight width={20} height={20} color="#fff" />
          </View>
        </Pressable>

        {/* Síntomas */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, {color: colors.text}]}>Cuéntanos qué sientes</Text>
          <Pressable onPress={() => goTo('Síntomas')}>
            <Text style={[styles.link, {color: colors.primary}]}>Ver todos &gt;</Text>
          </Pressable>
        </View>
        <Text style={[styles.sectionSub, {color: colors.textMuted}]}>Te orientamos según tu síntoma</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {QUICK.map(q => (
            <Pressable key={q.title} onPress={() => openSymptom(q.title)} style={[styles.chip, card]}>
              <q.icon width={28} height={28} color={colors.primary} />
              <Text style={[styles.chipText, {color: colors.text}]} numberOfLines={2}>
                {q.title}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Doctores */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, {color: colors.text}]}>Doctores disponibles hoy</Text>
          <Pressable onPress={() => navigation.navigate('Citas', {screen: 'BookSymptom', initial: false})}>
            <Text style={[styles.link, {color: colors.primary}]}>Ver todos &gt;</Text>
          </Pressable>
        </View>
        <Text style={[styles.sectionSub, {color: colors.textMuted}]}>Agenda tu cita con nuestros especialistas</Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : doctors.length === 0 ? (
          <Text style={[styles.sectionSub, {color: colors.textMuted}]}>No hay doctores disponibles por ahora.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {doctors.map(d => (
              <Pressable key={d.id} onPress={() => navigation.navigate('Citas', {screen: 'BookTime', params: {doctor: d}, initial: false})} style={[styles.doctor, card]}>
                <View style={[styles.online, {backgroundColor: colors.success, borderColor: colors.surface}]} />
                {d.photo ? (
                  <Image source={{uri: `data:image/jpeg;base64,${d.photo}`}} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarEmpty, {backgroundColor: colors.primarySoft}]}>
                    <IconUsers width={32} height={32} color={colors.primary} />
                  </View>
                )}
                <Text style={[styles.doctorName, {color: colors.text}]} numberOfLines={1}>
                  {d.firstName} {d.lastName}
                </Text>
                {!!d.specialty && (
                  <Text style={[styles.doctorSpec, {color: colors.textMuted}]} numberOfLines={1}>
                    {d.specialty}
                  </Text>
                )}
                {!!d.ubication && (
                  <Text style={[styles.doctorLoc, {color: colors.text}]} numberOfLines={1}>
                    <Text style={styles.star}>★ </Text>
                    {d.ubication}
                    {!!d.reviewsCount && <Text style={[styles.doctorSpec, {color: colors.textMuted}]}> ({d.reviewsCount} reseñas)</Text>}
                  </Text>
                )}
                {!!d.scheduleStart && !!d.scheduleEnd && (
                  <View style={styles.scheduleRow}>
                    <IconClock width={13} height={13} color={colors.textMuted} />
                    <Text style={[styles.doctorSpec, {color: colors.text}]}>{d.scheduleStart} - {d.scheduleEnd}</Text>
                  </View>
                )}
                <View style={[styles.doctorBtn, {backgroundColor: colors.primary}]}>
                  <Text style={[styles.doctorBtnText, {color: colors.onPrimary}]}>Agendar cita</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {/* Accesos rápidos */}
        <View style={styles.shortcuts}>
          {shortcuts.map(sc => (
            <Pressable key={sc.title} onPress={sc.onPress} style={[styles.shortcut, {backgroundColor: sc.bg, borderColor: sc.border}]}>
              <View style={[styles.shortcutIcon, {backgroundColor: sc.border}]}>
                <sc.icon width={18} height={18} color={sc.tint} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.shortcutTitle, {color: colors.text}]} numberOfLines={1}>{sc.title}</Text>
                <Text style={[styles.shortcutSub, {color: colors.textMuted}]} numberOfLines={2}>{sc.sub}</Text>
              </View>
              <IconChevronRight width={14} height={14} color={sc.tint} />
            </Pressable>
          ))}
        </View>

        {/* Banner */}
        <View style={[styles.banner, card]}>
          <View style={[styles.bannerIcon, {backgroundColor: colors.primarySoft}]}>
            <IconUsers width={24} height={24} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.bannerTitle, {color: colors.text}]}>Tu salud bucal es nuestra prioridad</Text>
            <Text style={[styles.bannerSub, {color: colors.textMuted}]}>
              Profesionales verificados • Atención segura • Tecnología moderna
            </Text>
          </View>
          <Image source={doctorsTeam} style={[styles.bannerImg, mode === 'dark' && styles.heroImgDark]} resizeMode="contain" />
        </View>
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
    </View>
  );
}

const shadow = {shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3};

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10},
  content: {paddingHorizontal: 20, paddingTop: 8},
  hero: {borderRadius: radius.xl, padding: 20, minHeight: 205, overflow: 'hidden', ...shadow},
  badge: {position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, zIndex: 2, ...shadow},
  dot: {width: 8, height: 8, borderRadius: 4, marginRight: 6},
  badgeText: {fontFamily: fonts.medium, fontSize: 12},
  heroText: {width: '58%', marginTop: 28},
  hello: {fontFamily: fonts.medium, fontSize: 14},
  heroTitle: {fontFamily: fonts.bold, fontSize: 32, lineHeight: 40},
  heroSub: {fontFamily: fonts.regular, fontSize: 13, marginTop: 8},
  heroImg: {position: 'absolute', right: 0, bottom: 0, width: 112, height: 155},
  heroImgDark: {backgroundColor: '#F4F8FF', borderRadius: 18},
  heroImgRight: {right: 8},
  emergency: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 14, marginTop: 18, ...shadow},
  emergencyIcon: {width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', marginRight: 12},
  emergencyTitle: {fontFamily: fonts.semibold, fontSize: 15, color: '#fff'},
  emergencySub: {fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.9)'},
  emergencyArrow: {width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center'},
  sectionHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 26},
  sectionTitle: {fontFamily: fonts.bold, fontSize: 18},
  link: {fontFamily: fonts.semibold, fontSize: 13},
  sectionSub: {fontFamily: fonts.regular, fontSize: 13, marginTop: 2},
  chips: {paddingVertical: 14, paddingRight: 8},
  chip: {width: 76, height: 86, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginRight: 10, paddingHorizontal: 4, ...shadow},
  chipImg: {width: 40, height: 40, borderRadius: 20},
  chipText: {fontFamily: fonts.semibold, fontSize: 10, textAlign: 'center', marginTop: 8},
  loader: {marginVertical: 24},
  doctor: {width: 165, borderRadius: radius.lg, padding: 14, alignItems: 'center', marginRight: 12, ...shadow},
  online: {position: 'absolute', top: 12, right: 12, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, zIndex: 2},
  avatar: {width: 84, height: 84, borderRadius: 42, marginBottom: 10},
  avatarEmpty: {alignItems: 'center', justifyContent: 'center'},
  doctorName: {fontFamily: fonts.semibold, fontSize: 13},
  doctorSpec: {fontFamily: fonts.regular, fontSize: 11, marginTop: 2},
  doctorLoc: {fontFamily: fonts.medium, fontSize: 12, marginTop: 6},
  scheduleRow: {flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4},
  star: {color: '#F5B301'},
  doctorBtn: {alignSelf: 'stretch', alignItems: 'center', borderRadius: radius.pill, paddingVertical: 9, marginTop: 10},
  doctorBtnText: {fontFamily: fonts.semibold, fontSize: 12},
  shortcuts: {flexDirection: 'row', gap: 8, marginTop: 4},
  shortcut: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.lg, borderWidth: 1, padding: 8},
  shortcutIcon: {width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},
  shortcutTitle: {fontFamily: fonts.semibold, fontSize: 11},
  shortcutSub: {fontFamily: fonts.regular, fontSize: 9, marginTop: 1},
  banner: {flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.lg, padding: 14, marginTop: 14, ...shadow},
  bannerIcon: {width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center'},
  bannerTitle: {fontFamily: fonts.semibold, fontSize: 13},
  bannerSub: {fontFamily: fonts.regular, fontSize: 11, marginTop: 3},
  bannerImg: {width: 84, height: 74},
  bottomSpace: {height: 24},
});
