import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import SymptomsScreen from './screens/SymptomsScreen';
import SymptomDetailScreen from './screens/SymptomDetailScreen';

const Stack = createNativeStackNavigator();

export default function SymptomsStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="SymptomsList" component={SymptomsScreen} />
      <Stack.Screen name="SymptomDetail" component={SymptomDetailScreen} />
    </Stack.Navigator>
  );
}
