import React, {useState} from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../core/themes/useTheme';
import {fonts, radius} from '../../core/themes/typography';
import {IconMapPin} from '../icons';

const ZOOM = 16;
const TILE = 256;

type Props = {
  latitude: number;
  longitude: number;
  height?: number;
  onPress?: () => void;
  /** Contenido flotante sobre el mapa (distancia, etc.). */
  children?: React.ReactNode;
};

/** Coordenadas geográficas a "píxel de mundo" de las teselas de OpenStreetMap. */
const project = (lat: number, lng: number) => {
  const n = 2 ** ZOOM;
  const rad = (lat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n,
  };
};

/** Mapa pequeño centrado en un punto, armado con teselas de OpenStreetMap (sin SDK ni clave). */
export default function MiniMap({latitude, longitude, height = 112, onPress, children}: Props) {
  const {colors} = useTheme();
  const [width, setWidth] = useState(0);
  const c = project(latitude, longitude);

  const tiles: {key: string; uri: string; left: number; top: number}[] = [];
  if (width > 0) {
    const x0 = Math.floor(c.x - width / 2 / TILE);
    const x1 = Math.floor(c.x + width / 2 / TILE);
    const y0 = Math.floor(c.y - height / 2 / TILE);
    const y1 = Math.floor(c.y + height / 2 / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = y0; ty <= y1; ty++) {
        tiles.push({
          key: `${tx}-${ty}`,
          uri: `https://tile.openstreetmap.org/${ZOOM}/${tx}/${ty}.png`,
          left: (tx - c.x) * TILE + width / 2,
          top: (ty - c.y) * TILE + height / 2,
        });
      }
    }
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="link"
      accessibilityLabel="Ver ubicación en el mapa"
      style={[styles.frame, {height, backgroundColor: colors.primarySoft, borderColor: colors.border}]}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {tiles.map(t => (
        <Image
          key={t.key}
          source={{uri: t.uri, headers: {'User-Agent': 'MiDentista/1.0 (mobile app)'}}}
          style={{position: 'absolute', left: t.left, top: t.top, width: TILE, height: TILE}}
        />
      ))}
      <View style={styles.pinWrap} pointerEvents="none">
        <View style={[styles.halo, {backgroundColor: colors.primary + '33'}]} />
        <View style={[styles.pin, {backgroundColor: colors.primary, borderColor: '#fff'}]}>
          <IconMapPin width={16} height={16} color="#fff" />
        </View>
      </View>
      {children}
      <Text style={styles.credit}>© OpenStreetMap</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth},
  pinWrap: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center'},
  halo: {position: 'absolute', width: 46, height: 46, borderRadius: 23},
  pin: {width: 30, height: 30, borderRadius: 15, borderWidth: 2, alignItems: 'center', justifyContent: 'center', elevation: 3},
  credit: {position: 'absolute', right: 6, bottom: 3, fontFamily: fonts.regular, fontSize: 8, color: '#334155', backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 4, borderRadius: 3},
});
