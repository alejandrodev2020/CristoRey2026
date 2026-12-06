import {useColorScheme} from 'react-native';
import {AppTheme, darkTheme, lightTheme} from './colors';

/** Tema activo según la configuración de claro/oscuro del teléfono. */
export const useTheme = (): AppTheme => {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
};
