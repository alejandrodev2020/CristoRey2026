import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '../../core/themes/colors';

export default function PlaceholderScreen({title}: {title: string}) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.sub}>Pendiente de implementar</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background},
  title: {fontSize: 22, fontWeight: '700', color: colors.text},
  sub: {marginTop: 4, color: colors.textMuted},
});
