import React, {useEffect, useState} from 'react';
import {KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {IToothRecord} from '../services/DoctorPanelService';
import {TOOTH_CONDITIONS} from './Odontogram';

interface Props {
  toothCode: number | null;
  initial?: IToothRecord;
  onSave: (record: IToothRecord) => void;
  /** Quita la pieza de la cita (solo si ya estaba registrada). */
  onRemove: (toothCode: number) => void;
  onClose: () => void;
}

/** Hoja inferior para registrar el estado, procedimiento y nota de una pieza. */
export default function ToothSheet({toothCode, initial, onSave, onRemove, onClose}: Props) {
  const {colors} = useTheme();
  const [conditionId, setConditionId] = useState(3);
  const [procedure, setProcedure] = useState('');
  const [surface, setSurface] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setConditionId(initial?.conditionId ?? 3);
    setProcedure(initial?.procedure ?? '');
    setSurface(initial?.surface ?? '');
    setNotes(initial?.notes ?? '');
  }, [toothCode, initial]);

  const input = (label: string, value: string, set: (v: string) => void, max: number, multiline = false) => (
    <View style={styles.field}>
      <Text style={[styles.label, {color: colors.textMuted}]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={set}
        maxLength={max}
        multiline={multiline}
        placeholder="Opcional"
        placeholderTextColor={colors.placeholder}
        style={[styles.input, multiline && styles.multiline, {color: colors.text, borderColor: colors.border, backgroundColor: colors.surface}]}
      />
    </View>
  );

  return (
    <Modal visible={toothCode != null} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, {backgroundColor: colors.background}]}>
          <Text style={[styles.title, {color: colors.text}]}>Pieza {toothCode}</Text>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, {color: colors.textMuted}]}>ESTADO</Text>
            <View style={styles.chips}>
              {TOOTH_CONDITIONS.map(c => {
                const on = conditionId === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setConditionId(c.id)}
                    style={[styles.chip, {backgroundColor: on ? c.fill : colors.surface, borderColor: on ? c.border : colors.border}]}>
                    <Text style={[styles.chipText, {color: on ? c.text === '#FFFFFF' ? '#374151' : c.text : colors.textMuted}]}>{c.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {input('PROCEDIMIENTO', procedure, setProcedure, 150)}
            {input('SUPERFICIE', surface, setSurface, 30)}
            {input('NOTA', notes, setNotes, 500, true)}
          </ScrollView>

          <View style={styles.actions}>
            {!!initial && (
              <Pressable onPress={() => toothCode != null && onRemove(toothCode)} style={[styles.btn, {borderColor: colors.danger}]}>
                <Text style={[styles.btnText, {color: colors.danger}]}>Quitar</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => toothCode != null && onSave({toothCode, conditionId, procedure, surface, notes})}
              style={[styles.btn, styles.save, {backgroundColor: colors.primary, borderColor: colors.primary}]}>
              <Text style={[styles.btnText, {color: colors.onPrimary}]}>Aceptar</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1, justifyContent: 'flex-end'},
  backdrop: {...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.45)'},
  sheet: {borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%'},
  title: {fontFamily: fonts.bold, fontSize: 18, marginBottom: 14},
  label: {fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 0.8},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 6},
  chip: {borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8},
  chipText: {fontFamily: fonts.semibold, fontSize: 12},
  field: {marginTop: 12},
  input: {borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, height: 44, marginTop: 6, fontFamily: fonts.regular, fontSize: 14},
  multiline: {height: 80, paddingTop: 10, textAlignVertical: 'top'},
  actions: {flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 16},
  btn: {borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 10},
  save: {minWidth: 110, alignItems: 'center'},
  btnText: {fontFamily: fonts.semibold, fontSize: 13},
});
