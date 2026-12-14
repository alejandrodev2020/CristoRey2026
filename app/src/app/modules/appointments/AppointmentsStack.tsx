import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import AppointmentsListScreen from './screens/AppointmentsListScreen';
import BookSymptomScreen from './screens/BookSymptomScreen';
import BookDoctorScreen from './screens/BookDoctorScreen';
import BookTimeScreen from './screens/BookTimeScreen';
import BookConfirmScreen from './screens/BookConfirmScreen';
import EmergencyScreen from '../doctors/screens/EmergencyScreen';

const Stack = createNativeStackNavigator();

export default function AppointmentsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="AppointmentsList" component={AppointmentsListScreen} />
      <Stack.Screen name="Emergency" component={EmergencyScreen} />
      <Stack.Screen name="BookSymptom" component={BookSymptomScreen} />
      <Stack.Screen name="BookDoctor" component={BookDoctorScreen} />
      <Stack.Screen name="BookTime" component={BookTimeScreen} />
      <Stack.Screen name="BookConfirm" component={BookConfirmScreen} options={{gestureEnabled: false}} />
    </Stack.Navigator>
  );
}
