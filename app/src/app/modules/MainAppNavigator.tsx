import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useTheme} from '../core/themes/useTheme';
import {fonts} from '../core/themes/typography';
import HomeScreen from './home/screens/HomeScreen';
import Profile from './home/screens/ProfileScreen';
import Symptoms from './symptoms/SymptomsStack';
import Appointments from './appointments/AppointmentsStack';
import {IconCalendar, IconDental, IconHome, IconUser} from '../shared/icons';

const Tab = createBottomTabNavigator();

const icons: Record<string, React.ComponentType<any>> = {
  Inicio: IconHome,
  Síntomas: IconDental,
  Citas: IconCalendar,
  Perfil: IconUser,
};

export function MainAppNavigator() {
  const {colors} = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {fontFamily: fonts.medium, fontSize: 11},
        tabBarStyle: {backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingBottom: 8, paddingTop: 6},
        tabBarIcon: ({color}) => {
          const Icon = icons[route.name];
          return <Icon width={24} height={24} color={color} />;
        },
      })}>
      <Tab.Screen name="Inicio" component={HomeScreen} />
      <Tab.Screen name="Síntomas" component={Symptoms} />
      <Tab.Screen name="Citas" component={Appointments} />
      <Tab.Screen name="Perfil" component={Profile} />
    </Tab.Navigator>
  );
}
