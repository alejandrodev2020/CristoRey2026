import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {authService} from '../../auth/services/AuthService';
import {ISymptom, pictureUri, symptomService} from "../../symptoms/services/SymptomService";
import {doctorService, IDoctor} from '../../doctors/services/DoctorService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import Logo from '../../../shared/components/Logo';
import {
  IconBell,
  IconChevronRight,
  IconDental,
  IconUsers,
} from '../../../shared/icons';

const tooth = require('../../../../assets/images/tooth.png');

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
  const card = {backgroundColor: colors.surface, shadowColor: colors.shadow};

  return (
    <SafeAreaView edges={['top']} style={[styles.root, {backgroundColor: colors.background}]}>
      <View style={styles.header}>
        <IconUsers width={26} height={26} color={colors.text} />
        <Logo size={34} />
        <Pressable hitSlop={10}>
          <IconBell width={26} height={26} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={[styles.hero, card]}>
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
          <Image source={tooth} style={styles.heroImg} resizeMode="contain" />
        </View>

        {/* Emergencia */}
        <Pressable onPress={() => navigation.navigate('Citas', {screen: 'BookSymptom', initial: false})} style={[styles.emergency, {backgroundColor: colors.danger}]}>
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
          {symptoms.map(sym => (
            <Pressable
              key={sym.id}
              onPress={() => navigation.navigate("Síntomas", {screen: "SymptomDetail", params: {symptom: sym}})}
              style={[styles.chip, card]}>
              {sym.picture ? (
                <Image source={{uri: pictureUri(sym.picture)}} style={styles.chipImg} />
              ) : (
                <IconDental width={30} height={30} color={colors.primary} />
              )}
              <Text style={[styles.chipText, {color: colors.text}]} numberOfLines={2}>
                {sym.title}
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
              <Pressable key={d.id} onPress={() => navigation.navigate('Citas', {screen: 'BookSymptom', initial: false})} style={[styles.doctor, card]}>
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
              </Pressable>
            ))}
          </ScrollView>
        )}
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const shadow = {shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3};

const styles = StyleSheet.create({
  root: {flex: 1},
  flex: {flex: 1},
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10},
  content: {paddingHorizontal: 20, paddingTop: 8},
  hero: {borderRadius: radius.xl, padding: 20, minHeight: 230, overflow: 'hidden', ...shadow},
  badge: {position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, zIndex: 2, ...shadow},
  dot: {width: 8, height: 8, borderRadius: 4, marginRight: 6},
  badgeText: {fontFamily: fonts.medium, fontSize: 12},
  heroText: {width: '58%', marginTop: 28},
  hello: {fontFamily: fonts.medium, fontSize: 14},
  heroTitle: {fontFamily: fonts.bold, fontSize: 32, lineHeight: 40},
  heroSub: {fontFamily: fonts.regular, fontSize: 13, marginTop: 8},
  heroImg: {position: 'absolute', right: -10, bottom: 0, width: 150, height: 170},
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
  chip: {width: 92, height: 98, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginRight: 12, paddingHorizontal: 6, ...shadow},
  chipImg: {width: 40, height: 40, borderRadius: 20},
  chipText: {fontFamily: fonts.medium, fontSize: 11, textAlign: 'center', marginTop: 8},
  loader: {marginVertical: 24},
  doctor: {width: 165, borderRadius: radius.lg, padding: 14, alignItems: 'center', marginRight: 12, ...shadow},
  online: {position: 'absolute', top: 12, right: 12, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, zIndex: 2},
  avatar: {width: 84, height: 84, borderRadius: 42, marginBottom: 10},
  avatarEmpty: {alignItems: 'center', justifyContent: 'center'},
  doctorName: {fontFamily: fonts.semibold, fontSize: 13},
  doctorSpec: {fontFamily: fonts.regular, fontSize: 11, marginTop: 2},
  bottomSpace: {height: 24},
});
