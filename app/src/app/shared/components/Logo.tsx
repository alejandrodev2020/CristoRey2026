import React from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../core/themes/useTheme';
import {fonts} from '../../core/themes/typography';
import {IconHeartFilled} from '../icons';

const tooth = require('../../../assets/images/tooth.png');

type Props = {
  /** Alto de la mascota en dp; el resto del logo escala con él. */
  size?: number;
  showTagline?: boolean;
};

/**
 * Logo horizontal de Mi Dentista armado en código (mascota + texto) para que el nombre
 * cambie de color en modo oscuro: "Mi" en tinta/blanco y "Dentista" en azul.
 */
export default function Logo({size = 46, showTagline = true}: Props) {
  const {colors} = useTheme();
  const wordSize = size * 0.54;

  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel="Mi Dentista">
      <Image source={tooth} style={{width: size, height: size}} resizeMode="contain" />
      <View style={{marginLeft: size * 0.2}}>
        <Text style={[styles.word, {fontSize: wordSize, lineHeight: wordSize * 1.25}]}>
          <Text style={{color: colors.text}}>Mi</Text>
          <Text style={{color: colors.primary}}>Dentista</Text>
        </Text>
        {showTagline && (
          <View style={styles.taglineRow}>
            <Text style={[styles.tagline, {color: colors.textMuted, fontSize: Math.max(size * 0.21, 9)}]}>
              Tu sonrisa, nuestra prioridad
            </Text>
            <IconHeartFilled width={size * 0.24} height={size * 0.24} color={colors.accent} style={styles.heart} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center'},
  word: {fontFamily: fonts.bold, includeFontPadding: false},
  taglineRow: {flexDirection: 'row', alignItems: 'center', marginTop: 1},
  tagline: {fontFamily: fonts.regular, includeFontPadding: false},
  heart: {marginLeft: 4},
});
