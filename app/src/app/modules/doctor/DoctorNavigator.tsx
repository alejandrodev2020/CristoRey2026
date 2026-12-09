import React, {useEffect, useState} from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useTheme} from '../../core/themes/useTheme';
import {fonts} from '../../core/themes/typography';
import Profile from '../home/screens/ProfileScreen';
import DoctorHomeScreen from './screens/DoctorHomeScreen';
import DoctorAgendaScreen from './screens/DoctorAgendaScreen';
import DoctorNotificationsScreen from './screens/DoctorNotificationsScreen';
import {doctorPanelService} from './services/DoctorPanelService';
import {IconBell, IconCalendar, IconHome, IconUser} from '../../shared/icons';

const Tab = createBottomTabNavigator();

const icons: Record<string, React.ComponentType<any>> = {
  Inicio: IconHome,
  Agenda: IconCalendar,
  Avisos: IconBell,
  Perfil: IconUser,
};

/** Navegación del modo doctor: inicio, agenda de citas, avisos y perfil. */
export function DoctorNavigator() {
  const {colors} = useTheme();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    doctorPanelService.getUnreadCount().then(setUnread).catch(() => undefined);
  }, []);

  return (
    <Tab.Navigator
      screenListeners={{state: () => { doctorPanelService.getUnreadCount().then(setUnread).catch(() => undefined); }}}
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
      <Tab.Screen name="Inicio" component={DoctorHomeScreen} />
      <Tab.Screen name="Agenda" component={DoctorAgendaScreen} />
      <Tab.Screen name="Avisos" component={DoctorNotificationsScreen} options={{tabBarBadge: unread > 0 ? unread : undefined}} />
      <Tab.Screen name="Perfil" component={Profile} />
    </Tab.Navigator>
  );
}
