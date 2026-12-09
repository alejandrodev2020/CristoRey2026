import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';

/** Estados de una pieza; los ids son los que guarda el backend. */
export const TOOTH_CONDITIONS = [
  {id: 1, label: 'Sano', fill: '#DBEAFE', border: '#60A5FA', text: '#1D4ED8'},
  {id: 2, label: 'Caries', fill: '#FEE2E2', border: '#F87171', text: '#B91C1C'},
  {id: 3, label: 'Tratado', fill: '#4ADE80', border: '#16A34A', text: '#064E3B'},
  {id: 4, label: 'Ausente', fill: '#9CA3AF', border: '#6B7280', text: '#FFFFFF'},
] as const;

export const conditionOf = (id?: number) => TOOTH_CONDITIONS.find(c => c.id === id);

// Numeración FDI, de izquierda a derecha como se ve al paciente de frente.
const PERMANENT = {
  upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
};
const PRIMARY = {
  upper: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65],
  lower: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75],
};

interface Props {
  /** Estado de cada pieza: código FDI → condición. Las piezas sin dato se ven en blanco. */
  states: Record<number, number>;
  selected?: number | null;
  onSelect?: (toothCode: number) => void;
}

/** Odontograma en herradura (arcada superior e inferior), con piezas permanentes o temporales. */
export default function Odontogram({states, selected, onSelect}: Props) {
  const {colors} = useTheme();
  const {width} = useWindowDimensions();
  const [primary, setPrimary] = useState(false);
  const set = primary ? PRIMARY : PERMANENT;

  const size = primary ? 30 : 25;
  const boxW = width - 32 - 32; // margen de pantalla + relleno de la tarjeta
  const rx = (boxW - size) / 2;
  const ry = primary ? 62 : 74;

  const arch = (codes: number[], upper: boolean) => {
    const n = codes.length;
    return (
      <View style={{width: boxW, height: ry + size}}>
        {codes.map((code, i) => {
          const theta = Math.PI - (i * Math.PI) / (n - 1);
          const left = boxW / 2 + rx * Math.cos(theta) - size / 2;
          const top = upper ? ry * (1 - Math.sin(theta)) : ry * Math.sin(theta);
          const c = conditionOf(states[code]);
          const isSel = selected === code;
          return (
            <Pressable
              key={code}
              onPress={() => onSelect?.(code)}
              hitSlop={3}
              accessibilityLabel={`Pieza ${code}`}
              style={[
                styles.tooth,
                {
                  left,
                  top,
                  width: size,
                  height: size,
                  backgroundColor: c?.fill ?? colors.surface,
                  borderColor: isSel ? colors.primary : c?.border ?? colors.border,
                  borderWidth: isSel ? 2.5 : 1.5,
                },
              ]}>
              <Text style={[styles.num, {color: c?.text ?? colors.textMuted}]}>{code}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    <View>
      <View style={[styles.toggle, {backgroundColor: colors.primarySoft}]}>
        {[false, true].map(isPrimary => (
          <Pressable
            key={String(isPrimary)}
            onPress={() => setPrimary(isPrimary)}
            style={[styles.toggleItem, primary === isPrimary && {backgroundColor: colors.primary}]}>
            <Text style={[styles.toggleText, {color: primary === isPrimary ? colors.onPrimary : colors.primary}]}>
              {isPrimary ? 'Temporales' : 'Permanentes'}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.arches}>
        {arch(set.upper, true)}
        <View style={styles.gap} />
        {arch(set.lower, false)}
      </View>

      <View style={styles.legend}>
        {TOOTH_CONDITIONS.map(c => (
          <View key={c.id} style={styles.legendItem}>
            <View style={[styles.dot, {backgroundColor: c.fill, borderColor: c.border}]} />
            <Text style={[styles.legendText, {color: colors.textMuted}]}>{c.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {flexDirection: 'row', alignSelf: 'center', borderRadius: radius.pill, padding: 3, marginBottom: 14},
  toggleItem: {borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6},
  toggleText: {fontFamily: fonts.semibold, fontSize: 12},
  arches: {alignItems: 'center'},
  gap: {height: 18},
  tooth: {position: 'absolute', borderRadius: 999, alignItems: 'center', justifyContent: 'center'},
  num: {fontFamily: fonts.bold, fontSize: 9},
  legend: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 14},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 5},
  dot: {width: 12, height: 12, borderRadius: 6, borderWidth: 1.5},
  legendText: {fontFamily: fonts.regular, fontSize: 11},
});
