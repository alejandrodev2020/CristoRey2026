import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import DoctorHomeScreen from './screens/DoctorHomeScreen';
import DoctorCalendarScreen from './screens/DoctorCalendarScreen';
import DoctorAppointmentScreen from './screens/DoctorAppointmentScreen';
import DoctorPatientsScreen from './screens/DoctorPatientsScreen';
import DoctorCreatePatientScreen from './screens/DoctorCreatePatientScreen';
import DoctorAgendaScreen from './screens/DoctorAgendaScreen';
import DoctorBookScreen from './screens/DoctorBookScreen';
import DoctorNotificationsScreen from './screens/DoctorNotificationsScreen';
import DoctorPatientTeethScreen from './screens/DoctorPatientTeethScreen';

const Stack = createNativeStackNavigator();

/**
 * Modo doctor: sin pestañas, igual que la app de Play Store. Se navega con el menú lateral
 * (hamburguesa): Inicio, Calendario, Mis pacientes, Crear paciente y Cerrar sesión.
 */
export function DoctorNavigator() {
  return (
    <Stack.Navigator initialRouteName="DoctorHome" screenOptions={{headerShown: false}}>
      <Stack.Screen name="DoctorHome" component={DoctorHomeScreen} />
      <Stack.Screen name="DoctorCalendar" component={DoctorCalendarScreen} />
      <Stack.Screen name="DoctorAppointment" component={DoctorAppointmentScreen} />
      <Stack.Screen name="DoctorPatients" component={DoctorPatientsScreen} />
      <Stack.Screen name="DoctorCreatePatient" component={DoctorCreatePatientScreen} />
      <Stack.Screen name="Agenda" component={DoctorAgendaScreen} />
      <Stack.Screen name="DoctorBook" component={DoctorBookScreen} />
      <Stack.Screen name="DoctorNotifications" component={DoctorNotificationsScreen} />
      <Stack.Screen name="DoctorPatientTeeth" component={DoctorPatientTeethScreen} />
    </Stack.Navigator>
  );
}
