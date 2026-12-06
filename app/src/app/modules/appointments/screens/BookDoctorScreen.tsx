import React, {useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, useRoute} from '@react-navigation/native';
import WizardHeader from '../components/WizardHeader';
import {doctorService, IDoctor} from '../../doctors/services/DoctorService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconChevronRight, IconUsers} from '../../../shared/icons';

export default function BookDoctorScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const {symptom} = useRoute<any>().params;
  const [doctors, setDoctors] = useState<IDoctor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    doctorService.getActive(30).then(setDoctors).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView edges={['top']} style={[styles.root, {backgroundColor: colors.background}]}>
      <WizardHeader step={2} />
      <Text style={[styles.title, {color: colors.text}]}>Elige tu doctor</Text>
      <Text style={[styles.sub, {color: colors.textMuted}]}>Para: {symptom.title}</Text>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={doctors}
          keyExtractor={d => String(d.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={[styles.sub, {color: colors.textMuted}]}>No hay doctores disponibles.</Text>}
          renderItem={({item}) => (
            <Pressable
              onPress={() => navigation.navigate('BookTime', {symptom, doctor: item})}
              style={[styles.row, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              {item.photo ? (
                <Image source={{uri: `data:image/jpeg;base64,${item.photo}`}} style={styles.img} />
              ) : (
                <View style={[styles.img, styles.imgEmpty, {backgroundColor: colors.primarySoft}]}>
                  <IconUsers width={28} height={28} color={colors.primary} />
                </View>
              )}
              <View style={styles.body}>
                <Text style={[styles.name, {color: colors.text}]}>
                  {item.firstName} {item.lastName}
                </Text>
                {!!item.specialty && <Text style={[styles.spec, {color: colors.textMuted}]}>{item.specialty}</Text>}
              </View>
              <IconChevronRight width={20} height={20} color={colors.textMuted} />
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, paddingHorizontal: 20},
  title: {fontFamily: fonts.bold, fontSize: 24, textAlign: 'center', marginTop: 22},
  sub: {fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginTop: 6},
  loader: {marginTop: 40},
  list: {paddingVertical: 18},
  row: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 14, marginBottom: 12, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  img: {width: 60, height: 60, borderRadius: 30},
  imgEmpty: {alignItems: 'center', justifyContent: 'center'},
  body: {flex: 1, marginLeft: 12},
  name: {fontFamily: fonts.semibold, fontSize: 15},
  spec: {fontFamily: fonts.regular, fontSize: 12, marginTop: 2},
});
