import React, {useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SvgProps} from 'react-native-svg';
import {useTheme} from '../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../core/themes/typography';
import {IconChevronDown} from '../icons';

type Option = {id: number; name: string};

type Props = {
  label?: string;
  icon?: React.FC<SvgProps>;
  value: number | null;
  options: Option[];
  /** Título del cuadro: "Seleccionar departamento". */
  title: string;
  onChange: (id: number) => void;
};

/** Campo que se ve como AppInput y abre una lista en un cuadro centrado (como la app de Play Store). */
export default function SelectField({label, icon: Icon, value, options, title, onChange}: Props) {
  const {colors} = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.id === value);

  return (
    <View>
      {!!label && <Text style={[styles.label, {color: colors.text}]}>{label}</Text>}
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={[styles.field, {backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow}]}>
        {Icon && <Icon width={22} height={22} color={colors.primary} style={styles.leftIcon} />}
        <Text style={[styles.value, {color: selected ? colors.text : colors.placeholder}]} numberOfLines={1}>
          {selected?.name ?? 'Seleccionar'}
        </Text>
        <IconChevronDown width={22} height={22} color={colors.textMuted} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={[styles.sheet, {backgroundColor: colors.surface}]} onPress={() => {}}>
            <Text style={[styles.title, {color: colors.text}]}>{title}</Text>
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {options.map(o => (
                <Pressable
                  key={o.id}
                  onPress={() => {
                    onChange(o.id);
                    setOpen(false);
                  }}
                  style={({pressed}) => [styles.item, {borderBottomColor: colors.border, opacity: pressed ? 0.6 : 1}]}>
                  <Text
                    style={[
                      styles.itemText,
                      {color: o.id === value ? colors.primary : colors.text},
                      o.id === value && {fontFamily: fonts.semibold},
                    ]}>
                    {o.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable onPress={() => setOpen(false)} style={[styles.cancel, {backgroundColor: colors.surfaceMuted}]}>
              <Text style={[styles.cancelText, {color: colors.text}]}>Cancelar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
  value: {flex: 1, fontFamily: fonts.regular, fontSize: fontSizes.body},
  backdrop: {flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'center', paddingHorizontal: 22},
  sheet: {borderRadius: radius.xl, padding: 20, maxHeight: '70%'},
  title: {fontFamily: fonts.bold, fontSize: 18, marginBottom: 6, includeFontPadding: false},
  list: {flexGrow: 0},
  item: {paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth},
  itemText: {fontFamily: fonts.regular, fontSize: fontSizes.body},
  cancel: {marginTop: 14, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center'},
  cancelText: {fontFamily: fonts.semibold, fontSize: fontSizes.body},
});
