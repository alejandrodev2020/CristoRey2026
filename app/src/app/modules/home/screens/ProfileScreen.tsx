import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {logoutService} from '../../auth/services/LogoutService';
import {useTheme} from '../../../core/themes/useTheme';
import {fonts} from '../../../core/themes/typography';

/** Provisional: solo cierre de sesión hasta recrear el perfil completo. */
export default function ProfileScreen() {
  const {colors} = useTheme();
  const navigation = useNavigation();
  const logout = async () => {
    await logoutService.logout();
    navigation.dispatch(CommonActions.reset({index: 0, routes: [{name: 'Auth', params: {screen: 'Login'}}]}));
  };
  return (
    <SafeAreaView style={[styles.root, {backgroundColor: colors.background}]}>
      <Text style={[styles.title, {color: colors.text}]}>Perfil</Text>
      <Pressable onPress={logout}>
        <Text style={[styles.logout, {color: colors.danger}]}>Cerrar sesión</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  title: {fontFamily: fonts.bold, fontSize: 22},
  logout: {marginTop: 24, fontFamily: fonts.semibold},
});
