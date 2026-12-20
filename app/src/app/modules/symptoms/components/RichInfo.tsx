import React, {useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IconDental} from '../../../shared/icons';

const TIP = '#F59E0B';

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
    // Tras un párrafo que termina en ":" las líneas cortas y sin punto final son los puntos de la lista.
    const last = blocks[blocks.length - 1];
    const afterColon = last?.type === 'p' && last.text.endsWith(':');
    if ((afterColon || last?.type === 'list') && part.length <= 70 && !/[.!?]$/.test(part)) {
      if (last?.type === 'list') {
        last.items.push(part);
      } else if (last?.type === 'p') {
        blocks.pop();
        blocks.push({type: 'list', title: last.text, items: [part]});
      }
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
  const leadIndex = blocks.findIndex(b => b.type === 'p');
  // El último párrafo suelto es la sugerencia/recomendación: se muestra aparte del resto.
  let tipIndex = -1;
  for (let k = blocks.length - 1; k >= 0; k--) {
    if (blocks[k].type === 'gap') continue;
    if ((blocks[k].type === 'p' || blocks[k].type === 'quote') && k > leadIndex) tipIndex = k;
    break;
  }

  return (
    <View>
      {blocks.map((b, i) => {
        if (b.type === 'gap') return <View key={i} style={styles.gap} />;
        if ((b.type === 'p' || b.type === 'quote') && i === tipIndex) {
          return (
            <View key={i} style={[styles.tip, {backgroundColor: TIP + '14', borderColor: TIP + '66'}]}>
              <View style={styles.tipHead}>
                <View style={[styles.tipIcon, {backgroundColor: TIP}]}>
                  <Text style={styles.tipEmoji}>💡</Text>
                </View>
                <Text style={[styles.tipLabel, {color: TIP}]}>RECOMENDACIÓN</Text>
              </View>
              <Text style={[styles.tipText, {color: colors.text}]}>{b.text}</Text>
            </View>
          );
        }
        if (b.type === 'p') {
          return i === leadIndex ? (
            <Text key={i} style={[styles.lead, {color: colors.text}]}>{b.text}</Text>
          ) : (
            <Text key={i} style={[styles.p, {color: colors.text}]}>{b.text}</Text>
          );
        }
        if (b.type === 'quote') {
          return (
            <View key={i} style={[styles.quote, {backgroundColor: colors.primarySoft, borderLeftColor: colors.primary}]}>
              <Text style={[styles.quoteText, {color: colors.text}]}>{b.text}</Text>
            </View>
          );
        }
        return (
          <View key={i} style={[styles.card, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
            <View style={styles.cardHead}>
              <View style={[styles.cardIcon, {backgroundColor: colors.primarySoft}]}>
                <IconDental width={22} height={22} color={colors.textMuted} />
              </View>
              {!!b.title && <Text style={[styles.cardTitle, {color: colors.text}]}>{b.title.replace(/:$/, '')}</Text>}
            </View>
            {b.items.map((it, j) => (
              <View key={j} style={styles.item}>
                <View style={[styles.check, {backgroundColor: colors.primarySoft}]}>
                  <Text style={[styles.num, {color: colors.primary}]}>{j + 1}</Text>
                </View>
                <Text style={[styles.itemText, {color: colors.text}]}>{it}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: {height: 4},
  lead: {fontFamily: fonts.medium, fontSize: 16, lineHeight: 25, marginTop: 4},
  p: {fontFamily: fonts.regular, fontSize: 15, lineHeight: 24, marginTop: 12, opacity: 0.85},
  quote: {borderLeftWidth: 4, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14, marginTop: 16},
  quoteText: {fontFamily: fonts.medium, fontSize: 15, lineHeight: 23},
  card: {borderRadius: radius.xl, padding: 16, marginTop: 16, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 2},
  cardHead: {flexDirection: 'row', alignItems: 'center', marginBottom: 6},
  cardIcon: {width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  cardTitle: {flex: 1, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20},
  item: {flexDirection: 'row', alignItems: 'center', paddingVertical: 8},
  check: {width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  num: {fontFamily: fonts.bold, fontSize: 12},
  itemText: {flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21},
  tip: {borderWidth: 1, borderRadius: radius.lg, padding: 16, marginTop: 26},
  tipHead: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8},
  tipIcon: {width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
  tipEmoji: {fontSize: 13},
  tipLabel: {fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1},
  tipText: {fontFamily: fonts.regular, fontSize: 15, lineHeight: 23},
});
