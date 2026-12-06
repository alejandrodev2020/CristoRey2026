import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../core/themes/useTheme';
import {fonts, fontSizes} from '../../core/themes/typography';
import {IconCheck} from '../icons';

type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export default function AppCheckbox({label, checked, onChange}: Props) {
  const {colors} = useTheme();

  return (
    <Pressable
      onPress={() => onChange(!checked)}
      hitSlop={8}
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{checked}}>
      <View
        style={[
          styles.box,
          {backgroundColor: checked ? colors.primary : colors.surface, borderColor: checked ? colors.primary : colors.border},
        ]}>
        {checked && <IconCheck width={16} height={16} color={colors.onPrimary} />}
      </View>
      <Text style={[styles.label, {color: colors.textMuted}]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start'},
  box: {width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center'},
  label: {marginLeft: 10, fontFamily: fonts.regular, fontSize: fontSizes.body, includeFontPadding: false},
});
