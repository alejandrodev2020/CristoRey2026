import React, {useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts, radius} from '../../../core/themes/typography';
import {logoutService} from '../../auth/services/LogoutService';
import {IconMenu} from '../../../shared/icons';

type Item = {label: string; route: string};

const ITEMS: Item[] = [
  {label: 'Inicio', route: 'DoctorHome'},
  {label: 'Calendario', route: 'DoctorCalendar'},
  {label: 'Mis pacientes', route: 'DoctorPatients'},
  {label: 'Crear paciente', route: 'DoctorCreatePatient'},
];

/** Botón hamburguesa que abre el menú lateral del doctor (Inicio, Calendario, Pacientes, Cerrar sesión). */
export default function DoctorMenuButton({active}: {active: string}) {
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const [open, setOpen] = useState(false);

  const go = (route: string) => {
    setOpen(false);
    if (route !== active) navigation.navigate(route);
  };

  const logout = async () => {
    setOpen(false);
    await logoutService.logout();
    navigation.dispatch(CommonActions.reset({index: 0, routes: [{name: 'Auth', params: {screen: 'Login'}}]}));
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Abrir menú"
        style={[styles.button, {backgroundColor: colors.surface, shadowColor: colors.shadow}]}>
        <IconMenu width={24} height={24} color={colors.text} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <SafeAreaView edges={['top', 'bottom']} style={[styles.drawer, {backgroundColor: colors.surface}]}>
            <View style={styles.items}>
              {ITEMS.map(i => {
                const on = i.route === active;
                return (
                  <Pressable
                    key={i.route}
                    onPress={() => go(i.route)}
                    style={[styles.item, on && {backgroundColor: colors.primarySoft}]}>
                    <Text style={[styles.itemText, {color: on ? colors.primary : colors.textMuted}, on && {fontFamily: fonts.semibold}]}>
                      {i.label}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable onPress={logout} style={styles.item}>
                <Text style={[styles.itemText, {color: colors.textMuted}]}>Cerrar Sesión</Text>
              </Pressable>
            </View>
          </SafeAreaView>
          <Pressable style={styles.scrim} onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: {width: 0, height: 2}, elevation: 2},
  overlay: {flex: 1, flexDirection: 'row'},
  drawer: {width: '78%', maxWidth: 320},
  scrim: {flex: 1, backgroundColor: 'rgba(15,23,42,0.45)'},
  items: {paddingHorizontal: 8, paddingTop: 12, gap: 4},
  item: {borderRadius: 28, paddingHorizontal: 18, paddingVertical: 16},
  itemText: {fontFamily: fonts.medium, fontSize: 14},
});
