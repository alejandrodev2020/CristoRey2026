import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, TextInputProps, View} from 'react-native';
import {SvgProps} from 'react-native-svg';
import {useTheme} from '../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../core/themes/typography';
import {IconEye, IconEyeOff} from '../icons';

type Props = {
  label?: string;
  /** Ícono de Tabler a la izquierda (ver shared/icons). */
  icon?: React.FC<SvgProps>;
  /** `password` oculta el texto y agrega el ojito para mostrarlo. */
  type?: 'text' | 'password';
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  inputProps?: Omit<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'secureTextEntry'>;
};

export default function AppInput({label, icon: Icon, type = 'text', value, onChangeText, placeholder, inputProps}: Props) {
  const {colors} = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(type === 'password');
  const isPassword = type === 'password';
  const EyeIcon = hidden ? IconEyeOff : IconEye;

  return (
    <View>
      {!!label && <Text style={[styles.label, {color: colors.text}]}>{label}</Text>}
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: focused ? colors.primary : colors.border,
            shadowColor: colors.shadow,
          },
        ]}>
        {Icon && <Icon width={22} height={22} color={colors.primary} style={styles.leftIcon} />}
        <TextInput
          style={[styles.input, {color: colors.text}]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={isPassword && hidden}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          selectionColor={colors.primary}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden(v => !v)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}>
            <EyeIcon width={22} height={22} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {fontFamily: fonts.semibold, fontSize: fontSizes.label, marginBottom: 8, includeFontPadding: false},
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 16,
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  leftIcon: {marginRight: 12},
  input: {flex: 1, fontFamily: fonts.regular, fontSize: fontSizes.body, paddingVertical: 0},
});
