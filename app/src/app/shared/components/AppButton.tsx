import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text} from 'react-native';
import {SvgProps} from 'react-native-svg';
import {useTheme} from '../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../core/themes/typography';

type Props = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** Ícono de Tabler a la derecha del texto. */
  icon?: React.FC<SvgProps>;
};

export default function AppButton({label, onPress, loading = false, disabled = false, icon: Icon}: Props) {
  const {colors} = useTheme();
  const blocked = loading || disabled;

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityState={{disabled: blocked, busy: loading}}
      style={({pressed}) => [
        styles.button,
        {backgroundColor: colors.primary, shadowColor: colors.primary, opacity: blocked ? 0.65 : pressed ? 0.9 : 1},
      ]}>
      {loading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <>
          <Text style={[styles.label, {color: colors.onPrimary}]}>{label}</Text>
          {Icon && <Icon width={22} height={22} color={colors.onPrimary} style={styles.icon} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },
  label: {fontFamily: fonts.semibold, fontSize: fontSizes.button, letterSpacing: 0.4, includeFontPadding: false},
  icon: {marginLeft: 10},
});
