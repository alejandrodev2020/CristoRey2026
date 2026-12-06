import React from 'react';
import {StyleSheet, useWindowDimensions} from 'react-native';
import Svg, {Circle, Defs, Ellipse, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useTheme} from '../../core/themes/useTheme';

/**
 * Fondo de las pantallas de acceso: degradado vertical con formas suaves arriba a la derecha
 * y una cuadrícula de puntos arriba a la izquierda. Se adapta al modo claro/oscuro.
 */
export default function AuthBackground() {
  const {colors} = useTheme();
  const {width: w, height: h} = useWindowDimensions();

  const dots: {x: number; y: number}[] = [];
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      dots.push({x: w * 0.045 + col * w * 0.042, y: h * 0.062 + row * h * 0.0165});
    }
  }

  return (
    <Svg style={StyleSheet.absoluteFill} width={w} height={h} pointerEvents="none">
      <Defs>
        <LinearGradient id="authBg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.gradient[0]} />
          <Stop offset="1" stopColor={colors.gradient[1]} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} fill="url(#authBg)" />

      <Ellipse cx={w * 0.82} cy={h * 0.13} rx={w * 0.42} ry={h * 0.17} fill={colors.decoration.blob} />
      <Circle cx={w * 0.87} cy={h * 0.036} r={w * 0.045} fill={colors.decoration.circle} />
      <Circle cx={w * 0.925} cy={h * 0.067} r={w * 0.02} fill={colors.decoration.circle} />
      <Circle cx={w * 0.077} cy={h * 0.168} r={w * 0.026} fill={colors.decoration.circleSoft} />

      {dots.map((d, i) => (
        <Circle key={i} cx={d.x} cy={d.y} r={w * 0.0036} fill={colors.decoration.dot} />
      ))}
    </Svg>
  );
}
