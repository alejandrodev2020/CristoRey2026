import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Logo from '../../../shared/components/Logo';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts} from '../../../core/themes/typography';
import {IconCheck, IconChevronLeft} from '../../../shared/icons';

const STEPS = ['Síntoma', 'Doctor', 'Horario', 'Confirmación'];

/** Cabecera común del asistente: volver, logo y los 4 pasos. `step` va de 1 a 4; con `direct` solo se ven Horario y Confirmación. */
export default function WizardHeader({step, canGoBack = true, direct = false}: {step: number; canGoBack?: boolean; direct?: boolean}) {
  const {colors} = useTheme();
  const navigation = useNavigation();
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        {canGoBack ? (
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
            <IconChevronLeft width={26} height={26} color={colors.primary} />
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        <Logo size={34} />
        <View style={styles.back} />
      </View>
      <View style={styles.steps}>
        {STEPS.slice(direct ? 2 : 0).map((label, i) => {
          const n = i + (direct ? 3 : 1);
          const done = n < step || step === 4;
          const current = n === step;
          const bg = done || current ? colors.primary : colors.surfaceMuted;
          return (
            <React.Fragment key={label}>
              {i > 0 && <View style={[styles.line, {backgroundColor: n <= step ? colors.primary : colors.border}]} />}
              <View style={styles.stepCol}>
                <View
                  style={[
                    styles.circle,
                    {backgroundColor: bg},
                    current && step !== 4 && {borderWidth: 3, borderColor: colors.primarySoft},
                  ]}>
                  {done ? (
                    <IconCheck width={16} height={16} color={colors.onPrimary} />
                  ) : (
                    <Text style={[styles.num, {color: current ? colors.onPrimary : colors.textMuted}]}>{i + 1}</Text>
                  )}
                </View>
                <Text style={[styles.label, {color: current ? colors.text : colors.textMuted}]}>{label}</Text>
              </View>
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {paddingTop: 6},
  top: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  back: {width: 36, height: 36, justifyContent: 'center'},
  steps: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', marginTop: 16},
  stepCol: {alignItems: 'center', width: 72},
  line: {height: 2, width: 20, marginTop: 15},
  circle: {width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center'},
  num: {fontFamily: fonts.bold, fontSize: 13},
  label: {fontFamily: fonts.medium, fontSize: 10, marginTop: 6},
});
