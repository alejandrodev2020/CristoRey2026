import React, {useState} from 'react';
import {FlatList, Image, ImageURISource, NativeScrollEvent, NativeSyntheticEvent, StyleSheet, View} from 'react-native';
import {useTheme} from '../../core/themes/useTheme';
import {radius} from '../../core/themes/typography';

type Props = {
  /** Imágenes. Con una sola no se muestran los puntos. */
  images: ImageURISource[];
  height?: number;
  /** Se muestra si no hay imágenes. */
  fallback?: React.ReactNode;
};

/** Carrusel de fotos con puntos indicadores. Solo cambian las imágenes; el texto lo maneja quien lo usa. */
export default function ImageCarousel({images, height = 170, fallback}: Props) {
  const {colors} = useTheme();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View>
      <View style={[styles.frame, {height, backgroundColor: colors.primarySoft}]} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {images.length === 0 ? (
          <View style={styles.fallback}>{fallback}</View>
        ) : (
          width > 0 && (
            <FlatList
              data={images}
              horizontal
              pagingEnabled
              keyExtractor={(_, i) => String(i)}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onEnd}
              getItemLayout={(_, i) => ({length: width, offset: width * i, index: i})}
              renderItem={({item}) => <Image source={item} style={{width, height}} resizeMode="cover" />}
            />
          )
        )}
      </View>
      {images.length > 1 && (
        <View style={styles.dots}>
          {images.map((_, i) => (
            <View key={i} style={[styles.dot, {backgroundColor: i === index ? colors.primary : colors.primarySoft}]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {borderRadius: radius.xl, overflow: 'hidden'},
  fallback: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  dots: {flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12},
  dot: {width: 9, height: 9, borderRadius: 5},
});
