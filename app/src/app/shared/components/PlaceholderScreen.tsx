import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../core/themes/useTheme';
import {fonts} from '../../core/themes/typography';

export default function PlaceholderScreen({title}: {title: string}) {
  const {colors} = useTheme();
  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <Text style={[styles.title, {color: colors.text}]}>{title}</Text>
      <Text style={[styles.sub, {color: colors.textMuted}]}>Pendiente de implementar</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 22},
  sub: {marginTop: 4, fontFamily: fonts.regular},
});
