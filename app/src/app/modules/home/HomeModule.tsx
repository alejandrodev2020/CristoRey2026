import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {authService} from '../auth/services/AuthService';
import {logoutService} from '../auth/services/LogoutService';
import {colors} from '../../core/themes/colors';

/** Roles sembrados en el backend (DbContexts): 1 Administrador, 2 Doctor, 3 Paciente. */
const ROLE_LABELS: Record<number, string> = {1: 'SOY ADMIN', 2: 'SOY DOCTOR', 3: 'SOY PACIENTE'};
const ROLE_BY_NAME: Record<string, string> = {
  administrador: 'SOY ADMIN',
  doctor: 'SOY DOCTOR',
  paciente: 'SOY PACIENTE',
};

export function HomeModuleNavigator() {
  const navigation = useNavigation();
  const [label, setLabel] = useState('');

  useEffect(() => {
    authService.getUser().then(user => {
      const role = user?.authRole;
      setLabel(
        (role?.id && ROLE_LABELS[role.id]) || ROLE_BY_NAME[(role?.name ?? '').toLowerCase()] || 'ROL DESCONOCIDO',
      );
    });
  }, []);

  const logout = async () => {
    await logoutService.logout();
    navigation.dispatch(CommonActions.reset({index: 0, routes: [{name: 'Auth', params: {screen: 'Login'}}]}));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={logout}>
        <Text style={styles.logout}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background},
  label: {fontSize: 32, fontWeight: '800', color: colors.primary},
  logout: {marginTop: 32, color: colors.danger, fontWeight: '600'},
});
