import React, {useMemo, useState} from 'react';
import Svg, {G, Path, Text as SvgText} from 'react-native-svg';
import {buildOdontogram, fissure, toothName, toothPath} from './odontogramGeometry';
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
  const geom = useMemo(() => buildOdontogram(primary), [primary]);
  const boxW = Math.min(width - 32 - 32, 420);
  const scale = boxW / geom.width;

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
        <Svg width={boxW} height={geom.height * scale} viewBox={`0 0 ${geom.width} ${geom.height}`}>
          {geom.gums.map((g, i) => (
            <G key={`gum${i}`}>
              <Path d={g.d} stroke="#F2A3A8" strokeWidth={g.width + 8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Path d={g.d} stroke="#F9CACD" strokeWidth={g.width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </G>
          ))}
          {geom.teeth.map(t => {
            const c = conditionOf(states[t.code]);
            const isSel = selected === t.code;
            return (
              <G key={t.code} onPress={() => onSelect?.(t.code)}>
                <G transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
                  <Path d={toothPath(t)} fill={c?.fill ?? '#FFFDF8'} stroke={isSel ? colors.primary : c?.border ?? '#BDB3A3'} strokeWidth={isSel ? 3.5 : 1.8} strokeLinejoin="round" />
                  {!!fissure(t) && <Path d={fissure(t)} stroke={c?.border ?? '#C9CFD8'} strokeWidth={1.2} strokeLinecap="round" fill="none" />}
                </G>
                <SvgText
                  x={t.lx}
                  y={t.ly + 3.5}
                  fontSize={11 / scale}
                  fontWeight="bold"
                  textAnchor="middle"
                  fill={isSel ? colors.primary : colors.textMuted}>
                  {t.code}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </View>

      <View style={[styles.info, {backgroundColor: selected != null ? colors.primarySoft : colors.surfaceMuted}]}>
        <Text style={[styles.infoText, {color: selected != null ? colors.primary : colors.textMuted}]}>
          {selected != null
            ? `Pieza ${selected} · ${toothName(selected)}${conditionOf(states[selected]) ? ` · ${conditionOf(states[selected])?.label}` : ' · sin registro'}`
            : 'Toca una pieza para ver su estado y marcarla.'}
        </Text>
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
  info: {borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9, marginTop: 10},
  infoText: {fontFamily: fonts.semibold, fontSize: 12, textAlign: 'center'},
  legend: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 14},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 5},
  dot: {width: 12, height: 12, borderRadius: 6, borderWidth: 1.5},
  legendText: {fontFamily: fonts.regular, fontSize: 11},
});
