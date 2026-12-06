import React, {useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import WizardHeader from '../components/WizardHeader';
import {ISymptom, pictureUri, symptomService} from '../../symptoms/services/SymptomService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconChevronRight, IconDental} from '../../../shared/icons';

export default function BookSymptomScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<ISymptom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    symptomService.getAll().then(setItems).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView edges={['top']} style={[styles.root, {backgroundColor: colors.background}]}>
      <WizardHeader step={1} />
      <Text style={[styles.title, {color: colors.text}]}>¿Qué sientes?</Text>
      <Text style={[styles.sub, {color: colors.textMuted}]}>Elige el síntoma para asignarte al doctor</Text>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={s => String(s.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={[styles.sub, {color: colors.textMuted}]}>No hay síntomas disponibles.</Text>}
          renderItem={({item}) => (
            <Pressable
              onPress={() => navigation.navigate('BookDoctor', {symptom: item})}
              style={[styles.row, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
              {item.picture ? (
                <Image source={{uri: pictureUri(item.picture)}} style={styles.img} />
              ) : (
                <View style={[styles.img, styles.imgEmpty, {backgroundColor: colors.primarySoft}]}>
                  <IconDental width={28} height={28} color={colors.primary} />
                </View>
              )}
              <Text style={[styles.rowTitle, {color: colors.text}]} numberOfLines={2}>
                {item.title}
              </Text>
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
  row: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 12, marginBottom: 12, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 2},
  img: {width: 56, height: 56, borderRadius: 28, marginRight: 12},
  imgEmpty: {alignItems: 'center', justifyContent: 'center'},
  rowTitle: {flex: 1, fontFamily: fonts.semibold, fontSize: 15},
});
