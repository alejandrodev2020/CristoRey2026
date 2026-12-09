import React from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import {IDoctor} from '../../doctors/services/DoctorService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconUsers} from '../../../shared/icons';

export default function DoctorCard({doctor}: {doctor: IDoctor}) {
  const {colors} = useTheme();
  return (
    <View style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
      {doctor.photo ? (
        <Image source={{uri: `data:image/jpeg;base64,${doctor.photo}`}} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.empty, {backgroundColor: colors.primarySoft}]}>
          <IconUsers width={34} height={34} color={colors.primary} />
        </View>
      )}
      <View style={styles.body}>
        <Text style={[styles.name, {color: colors.text}]}>
          {doctor.firstName} {doctor.lastName}
        </Text>
        {!!doctor.specialty && <Text style={[styles.spec, {color: colors.textMuted}]}>{doctor.specialty}</Text>}
        {!!doctor.reviewsCount && (
          <Text style={[styles.spec, {color: colors.textMuted}]}>
            <Text style={{color: '#F5B301'}}>★ </Text>({doctor.reviewsCount} reseñas)
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: 16, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  avatar: {width: 64, height: 64, borderRadius: 32},
  empty: {alignItems: 'center', justifyContent: 'center'},
  body: {flex: 1, marginLeft: 14},
  name: {fontFamily: fonts.bold, fontSize: 16},
  spec: {fontFamily: fonts.regular, fontSize: 13, marginTop: 2},
});
