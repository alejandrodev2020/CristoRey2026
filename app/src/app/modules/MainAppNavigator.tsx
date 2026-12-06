import React from 'react';
import {HomeModuleNavigator} from './home/HomeModule';

// Por ahora solo Home. Las pestañas (Síntomas, Citas, Perfil) se agregan después.
export function MainAppNavigator() {
  return <HomeModuleNavigator />;
}
