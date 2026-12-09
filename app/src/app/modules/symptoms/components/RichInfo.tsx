import React, {useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconCheck, IconDental} from '../../../shared/icons';

type Block =
  | {type: 'p'; text: string}
  | {type: 'gap'}
  | {type: 'quote'; text: string}
  | {type: 'list'; title?: string; items: string[]};

const BULLET = /^(?:[-*•✓✔]\s+)/;
const QUOTE = /^(?:>\s*|["“”«]\s*)/;

/**
 * Convierte la descripción que viene del backend en bloques. Como el campo del panel web es de una
 * sola línea, los saltos se escriben con "|" (o con salto de línea real):
 *   - un texto normal es un párrafo; un segmento vacío es un espacio mayor
 *   - "- algo" / "• algo" son los puntos con check; la línea anterior que termina en ":" es su título
 *   - "> frase" (o entre comillas) es la frase destacada
 */
export function parseInfo(raw?: string): Block[] {
  const blocks: Block[] = [];
  const parts = (raw ?? '').split(/\r?\n|\|/).map(s => s.trim());
  for (const part of parts) {
    if (!part) {
      if (blocks.length && blocks[blocks.length - 1].type !== 'gap') blocks.push({type: 'gap'});
      continue;
    }
    if (BULLET.test(part)) {
      const text = part.replace(BULLET, '').trim();
      const last = blocks[blocks.length - 1];
      if (last?.type === 'list') {
        last.items.push(text);
      } else {
        let title: string | undefined;
        if (last?.type === 'p' && last.text.endsWith(':')) {
          title = last.text;
          blocks.pop();
        }
        blocks.push({type: 'list', title, items: [text]});
      }
      continue;
    }
    if (QUOTE.test(part)) {
      blocks.push({type: 'quote', text: part.replace(QUOTE, '').replace(/["“”»]$/, '').trim()});
      continue;
    }
    blocks.push({type: 'p', text: part});
  }
  return blocks;
}

/** Texto enriquecido de Diagnóstico / Tratamiento: párrafos, tarjeta con checks y frase destacada. */
export default function RichInfo({text}: {text?: string}) {
  const {colors} = useTheme();
  const blocks = useMemo(() => parseInfo(text), [text]);

  return (
    <View>
      {blocks.map((b, i) => {
        if (b.type === 'gap') return <View key={i} style={styles.gap} />;
        if (b.type === 'p') return <Text key={i} style={[styles.p, {color: colors.textMuted}]}>{b.text}</Text>;
        if (b.type === 'quote') {
          return (
            <View key={i} style={[styles.quote, {backgroundColor: colors.primarySoft}]}>
              <Text style={[styles.quoteMark, {color: colors.primary}]}>“</Text>
              <Text style={[styles.quoteText, {color: colors.primary}]}>{b.text}</Text>
            </View>
          );
        }
        return (
          <View key={i} style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
            <View style={styles.cardHead}>
              <View style={[styles.cardIcon, {backgroundColor: colors.primarySoft}]}>
                <IconDental width={22} height={22} color={colors.textMuted} />
              </View>
              {!!b.title && <Text style={[styles.cardTitle, {color: colors.text}]}>{b.title}</Text>}
            </View>
            {b.items.map((it, j) => (
              <View key={j} style={styles.item}>
                <View style={[styles.check, {backgroundColor: colors.primary}]}>
                  <IconCheck width={14} height={14} color={colors.onPrimary} />
                </View>
                <Text style={[styles.itemText, {color: colors.textMuted}]}>{it}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: {height: 10},
  p: {fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, marginTop: 4},
  quote: {flexDirection: 'row', alignItems: 'flex-start', borderRadius: radius.lg, padding: 16, marginTop: 14},
  quoteMark: {fontFamily: fonts.bold, fontSize: 28, lineHeight: 30, marginRight: 10},
  quoteText: {flex: 1, fontFamily: fonts.medium, fontSize: 13, lineHeight: 20},
  card: {borderRadius: radius.xl, padding: 16, marginVertical: 14, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  cardHead: {flexDirection: 'row', alignItems: 'center', marginBottom: 12},
  cardIcon: {width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  cardTitle: {flex: 1, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 18},
  item: {flexDirection: 'row', alignItems: 'center', marginTop: 10},
  check: {width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  itemText: {flex: 1, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17},
});
