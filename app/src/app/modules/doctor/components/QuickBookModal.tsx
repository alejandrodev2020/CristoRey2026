import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, TextInputProps, View,
} from 'react-native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, fontSizes, radius} from '../../../core/themes/typography';
import {Alert} from '../../../shared/components/app-alert/AppAlert';
import {getFriendlyError} from '../../../shared/utils/getFriendlyError';
import {doctorPanelService, IPatientLite} from '../services/DoctorPanelService';
import SelectField from '../../../shared/components/SelectField';
import {CITIES, DEPARTMENTS} from '../../auth/data/locations';
import {IconChevronLeft, IconChevronRight} from '../../../shared/icons';

const WEEK = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

type View_ = 'form' | 'pick' | 'new';

interface Props {
  /** Día y hora (HH:mm) tocados en el calendario; null = cerrado. */
  slot: {date: Date; time: string} | null;
  onClose: () => void;
  onCreated: () => void;
}

const fullName = (p: {firstName: string; lastName: string}) => `${p.firstName} ${p.lastName}`.trim();
const initials = (p: {firstName: string; lastName: string}) =>
  `${p.firstName.trim()[0] ?? ''}${p.lastName.trim()[0] ?? ''}`.toUpperCase() || '?';

/** Pop-up rápido para agendar una cita tocando una casilla del calendario. */
export default function QuickBookModal({slot, onClose, onCreated}: Props) {
  const {colors} = useTheme();
  const [view, setView] = useState<View_>('form');

  const [patients, setPatients] = useState<IPatientLite[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [patient, setPatient] = useState<IPatientLite | null>(null);

  const [motive, setMotive] = useState('');
  const [cost, setCost] = useState('');
  const [paid, setPaid] = useState(false);
  const [saving, setSaving] = useState(false);

  // Paciente nuevo
  const [nFirst, setNFirst] = useState('');
  const [nLast, setNLast] = useState('');
  const [nPhone, setNPhone] = useState('');
  const [nCi, setNCi] = useState('');
  const [nNit, setNNit] = useState('');
  const [nDept, setNDept] = useState<number | null>(1);
  const [nCity, setNCity] = useState<number | null>(2);
  const [nGender, setNGender] = useState(1);
  const [nError, setNError] = useState('');

  const loadPatients = () => {
    setLoading(true);
    return doctorPanelService
      .getPatients()
      .then(list => {
        setPatients(list);
        return list;
      })
      .catch(() => {
        setPatients([]);
        return [] as IPatientLite[];
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!slot) return;
    setView('form');
    setPatient(null);
    setSearch('');
    setMotive('');
    setCost('');
    setPaid(false);
    if (patients.length === 0) loadPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? patients.filter(p => `${fullName(p)} ${p.phone ?? ''} ${p.ci ?? ''}`.toLowerCase().includes(q)) : patients;
  }, [patients, search]);

  const openNew = () => {
    const parts = search.trim().split(/\s+/).filter(Boolean);
    const digits = /^[\d+\s-]+$/.test(search.trim());
    setNFirst(digits ? '' : parts.slice(0, Math.max(1, parts.length - 1)).join(' ').replace(/^./, c => c.toUpperCase()));
    setNLast(!digits && parts.length > 1 ? parts[parts.length - 1].replace(/^./, c => c.toUpperCase()) : '');
    setNPhone(digits ? search.trim() : '');
    setNCi('');
    setNNit('');
    setNDept(1);
    setNCity(2);
    setNGender(1);
    setNError('');
    setView('new');
  };

  const saveNew = async () => {
    if (!nFirst.trim() || !nPhone.trim()) {
      setNError('Completa nombres y celular.');
      return;
    }
    setSaving(true);
    setNError('');
    try {
      const me = await doctorPanelService.getProfile().catch(() => null);
      await doctorPanelService.createPatient({
        firstName: nFirst, lastName: nLast, phone: nPhone, ci: nCi || nPhone, nit: nNit,
        departamentId: nDept ?? 1, cityId: nCity ?? 2, genderId: nGender, doctorId: me?.id,
      });
      const list = await loadPatients();
      const created = list.find(p => (p.phone ?? '').trim() === nPhone.trim() && p.firstName.trim().toLowerCase() === nFirst.trim().toLowerCase());
      if (created) {
        setPatient(created);
        setView('form');
      } else {
        setSearch(nFirst.trim());
        setView('pick');
      }
    } catch (e) {
      setNError(getFriendlyError(e, 'No se pudo guardar el paciente.'));
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    if (!slot || !patient) return;
    if (!motive.trim()) {
      Alert.alert('Falta el motivo', 'Escribe el motivo de la consulta.', undefined, {variant: 'danger'});
      return;
    }
    const total = cost.trim() ? Number(cost.replace(',', '.')) : undefined;
    if (total !== undefined && Number.isNaN(total)) {
      Alert.alert('Costo no válido', 'Escribe solo números, por ejemplo 45.', undefined, {variant: 'danger'});
      return;
    }
    setSaving(true);
    try {
      await doctorPanelService.createAppointment({
        patientId: patient.id, date: slot.date, time: slot.time, motive, totalCost: total, wasPaid: paid, autoReminder: true,
      });
      onCreated();
    } catch (e) {
      Alert.alert('No se pudo guardar', getFriendlyError(e, 'Inténtalo con otro horario.'), undefined, {variant: 'danger'});
    } finally {
      setSaving(false);
    }
  };

  const input = [styles.input, {backgroundColor: colors.surface, borderColor: colors.border, color: colors.text}];
  const when = slot ? `${WEEK[slot.date.getDay()]} ${slot.date.getDate()} ${MONTHS[slot.date.getMonth()]} · ${slot.time}` : '';

  const avatar = (p: {firstName: string; lastName: string}, size = 40) => (
    <View style={[styles.avatar, {width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primarySoft}]}>
      <Text style={[styles.avatarText, {color: colors.primary, fontSize: size * 0.36}]}>{initials(p)}</Text>
    </View>
  );

  const field = (label: string, value: string, set: (t: string) => void, placeholder: string, props?: TextInputProps) => (
    <View style={styles.group}>
      <Text style={[styles.label, {color: colors.textMuted}]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={set}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        selectionColor={colors.primary}
        style={input}
        {...props}
      />
    </View>
  );

  const header = (title: string, sub?: string, onBack?: () => void) => (
    <View style={styles.header}>
      {onBack && (
        <Pressable onPress={onBack} hitSlop={10} style={[styles.back, {backgroundColor: colors.surface, borderColor: colors.border}]} accessibilityLabel="Volver">
          <IconChevronLeft width={20} height={20} color={colors.text} />
        </Pressable>
      )}
      <View style={styles.flex}>
        <Text style={[styles.title, {color: colors.text}]}>{title}</Text>
        {!!sub && <Text style={[styles.when, {color: colors.primary}]}>{sub}</Text>}
      </View>
    </View>
  );

  return (
    <Modal visible={!!slot} transparent animationType="fade" onRequestClose={() => (view === 'form' ? onClose() : setView(view === 'new' ? 'pick' : 'form'))} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.center} pointerEvents="box-none">
          <View style={[styles.card, {backgroundColor: colors.background}]}>
            {view === 'form' && (
              <>
                {header('Nueva cita', when)}
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                  <Text style={[styles.label, {color: colors.textMuted}]}>Paciente</Text>
                  <Pressable
                    onPress={() => setView('pick')}
                    style={[styles.selector, {backgroundColor: patient ? colors.primarySoft : colors.surface, borderColor: patient ? colors.primary : colors.border}]}>
                    {patient ? (
                      <>
                        {avatar(patient)}
                        <View style={styles.flex}>
                          <Text style={[styles.rowName, {color: colors.text}]} numberOfLines={1}>{fullName(patient)}</Text>
                          {!!patient.phone && <Text style={[styles.rowPhone, {color: colors.textMuted}]}>{patient.phone}</Text>}
                        </View>
                        <Text style={[styles.change, {color: colors.primary}]}>Cambiar</Text>
                      </>
                    ) : (
                      <>
                        <View style={[styles.avatar, styles.avatarEmpty, {borderColor: colors.border}]}>
                          <Text style={[styles.plus, {color: colors.textMuted}]}>+</Text>
                        </View>
                        <Text style={[styles.placeholder, {color: colors.textMuted}]}>Seleccionar paciente</Text>
                        <IconChevronRight width={18} height={18} color={colors.textMuted} />
                      </>
                    )}
                  </Pressable>

                  {field('Motivo de la consulta *', motive, setMotive, 'Ej. Limpieza dental')}
                  <View style={styles.line}>
                    <View style={styles.flex}>{field('Costo', cost, setCost, 'Opcional', {keyboardType: 'decimal-pad'})}</View>
                    <View style={styles.paid}>
                      <Text style={[styles.label, {color: colors.textMuted}]}>Pagada</Text>
                      <Switch value={paid} onValueChange={setPaid} trackColor={{true: colors.primary, false: colors.border}} thumbColor="#fff" />
                    </View>
                  </View>
                </ScrollView>
                <View style={styles.actions}>
                  <Pressable onPress={onClose} style={[styles.btn, {backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1}]}>
                    <Text style={[styles.btnText, {color: colors.text}]}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    disabled={!patient || saving}
                    onPress={save}
                    style={[styles.btn, {backgroundColor: colors.primary, opacity: !patient || saving ? 0.5 : 1}]}>
                    {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.btnText, {color: colors.onPrimary}]}>Agendar</Text>}
                  </Pressable>
                </View>
              </>
            )}

            {view === 'pick' && (
              <>
                {header('Paciente', undefined, () => setView('form'))}
                <TextInput
                  autoFocus
                  style={input}
                  placeholder="Buscar por nombre, celular o C.I."
                  placeholderTextColor={colors.placeholder}
                  selectionColor={colors.primary}
                  value={search}
                  onChangeText={setSearch}
                />
                <Pressable onPress={openNew} style={[styles.newRow, {backgroundColor: colors.primarySoft, borderColor: colors.primary}]}>
                  <View style={[styles.avatar, {width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary}]}>
                    <Text style={[styles.plus, {color: colors.onPrimary}]}>+</Text>
                  </View>
                  <Text style={[styles.newText, {color: colors.primary}]}>
                    {search.trim() ? `Crear “${search.trim()}”` : 'Nuevo paciente'}
                  </Text>
                </Pressable>
                <View style={styles.list}>
                  {loading ? (
                    <ActivityIndicator color={colors.primary} style={styles.loader} />
                  ) : filtered.length === 0 ? (
                    <Text style={[styles.empty, {color: colors.textMuted}]}>Sin resultados. Puedes crearlo arriba.</Text>
                  ) : (
                    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                      {filtered.map(p => (
                        <Pressable
                          key={p.id}
                          onPress={() => {
                            setPatient(p);
                            setView('form');
                          }}
                          style={[styles.row, {borderBottomColor: colors.border}]}>
                          {avatar(p)}
                          <View style={styles.flex}>
                            <Text style={[styles.rowName, {color: colors.text}]} numberOfLines={1}>{fullName(p)}</Text>
                            {!!p.phone && <Text style={[styles.rowPhone, {color: colors.textMuted}]}>{p.phone}</Text>}
                          </View>
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                </View>
              </>
            )}

            {view === 'new' && (
              <>
                {header('Nuevo paciente', undefined, () => setView('pick'))}
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                  {field('Nombres *', nFirst, setNFirst, 'Nombres', {autoCapitalize: 'words'})}
                  {field('Apellidos', nLast, setNLast, 'Apellidos', {autoCapitalize: 'words'})}
                  {field('Celular *', nPhone, setNPhone, 'Número de celular', {keyboardType: 'phone-pad'})}
                  {field('Carnet de identidad', nCi, setNCi, 'Opcional', {keyboardType: 'number-pad'})}
                  {field('NIT', nNit, setNNit, 'Opcional', {keyboardType: 'number-pad'})}
                  <View style={styles.group}>
                    <SelectField label="Departamento" title="Seleccionar departamento" options={DEPARTMENTS} value={nDept} onChange={setNDept} />
                  </View>
                  <View style={styles.group}>
                    <SelectField label="Ciudad" title="Seleccionar ciudad" options={CITIES} value={nCity} onChange={setNCity} />
                  </View>
                  <Text style={[styles.label, styles.group, {color: colors.textMuted, marginBottom: 0}]}>Género</Text>
                  <View style={styles.genders}>
                    {[{id: 1, name: 'Hombre'}, {id: 2, name: 'Mujer'}].map(g => {
                      const on = nGender === g.id;
                      return (
                        <Pressable
                          key={g.id}
                          onPress={() => setNGender(g.id)}
                          style={[styles.gender, {backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border}]}>
                          <Text style={[styles.btnText, {color: on ? colors.onPrimary : colors.text}]}>{g.name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {!!nError && <Text style={[styles.error, {color: colors.danger}]}>{nError}</Text>}
                </ScrollView>
                <View style={styles.actions}>
                  <Pressable onPress={() => setView('pick')} style={[styles.btn, {backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1}]}>
                    <Text style={[styles.btnText, {color: colors.text}]}>Cancelar</Text>
                  </Pressable>
                  <Pressable disabled={saving} onPress={saveNew} style={[styles.btn, {backgroundColor: colors.primary, opacity: saving ? 0.6 : 1}]}>
                    {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.btnText, {color: colors.onPrimary}]}>Guardar y elegir</Text>}
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  backdrop: {...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)'},
  center: {flex: 1, justifyContent: 'center', paddingHorizontal: 18},
  card: {borderRadius: radius.lg, padding: 18, maxHeight: '90%'},
  header: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14},
  back: {width: 36, height: 36, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 18},
  when: {fontFamily: fonts.semibold, fontSize: 13, marginTop: 2, textTransform: 'capitalize'},
  group: {marginTop: 14},
  label: {fontFamily: fonts.semibold, fontSize: 12, marginBottom: 6},
  input: {height: 48, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: fontSizes.body},
  selector: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10},
  placeholder: {flex: 1, fontFamily: fonts.medium, fontSize: 14},
  avatar: {alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 20},
  avatarEmpty: {borderWidth: 1.5, borderStyle: 'dashed'},
  avatarText: {fontFamily: fonts.bold},
  plus: {fontFamily: fonts.bold, fontSize: 22, lineHeight: 26},
  line: {flexDirection: 'row', alignItems: 'flex-end', gap: 14},
  paid: {alignItems: 'center', paddingBottom: 6},
  list: {height: 250, marginTop: 8},
  loader: {marginTop: 40},
  empty: {textAlign: 'center', marginTop: 40, fontFamily: fonts.regular, fontSize: 13},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth},
  rowName: {fontFamily: fonts.semibold, fontSize: 14},
  rowPhone: {fontFamily: fonts.regular, fontSize: 12, marginTop: 1},
  newRow: {flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, padding: 10, borderRadius: radius.md, borderWidth: 1},
  newText: {flex: 1, fontFamily: fonts.semibold, fontSize: 14},
  change: {fontFamily: fonts.semibold, fontSize: 12},
  genders: {flexDirection: 'row', gap: 12, marginTop: 6},
  gender: {flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  error: {fontFamily: fonts.medium, fontSize: 13, marginTop: 12},
  actions: {flexDirection: 'row', gap: 12, marginTop: 18},
  btn: {flex: 1, height: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center'},
  btnText: {fontFamily: fonts.semibold, fontSize: 14},
});
