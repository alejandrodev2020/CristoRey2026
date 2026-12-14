import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts} from '../../../core/themes/typography';
import {IconCheck} from '../../../shared/icons';

type Props = {checked: boolean; onChange: (checked: boolean) => void};

/** Check del recordatorio automático que el backend envía antes de la cita. */
export default function ReminderCheck({checked, onChange}: Props) {
  const {colors} = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      hitSlop={8}
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{checked}}>
      <View
        style={[styles.box, {borderColor: checked ? colors.primary : colors.border}, checked && {backgroundColor: colors.primary}]}>
        {checked && <IconCheck width={14} height={14} color={colors.onPrimary} />}
      </View>
      <Text style={[styles.text, {color: colors.text}]}>Recordar automáticamente 1 hora antes</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4},
  box: {width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center'},
  text: {flex: 1, fontFamily: fonts.medium, fontSize: 13},
});
