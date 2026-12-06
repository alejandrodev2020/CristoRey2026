export type ThemeColors = {
  /** Fondo base de cualquier pantalla. */
  background: string;
  /** Degradado vertical del fondo de autenticación. */
  gradient: [string, string];
  /** Tarjetas, inputs y superficies elevadas. */
  surface: string;
  /** Superficies secundarias (chips, filas). */
  surfaceMuted: string;
  text: string;
  textMuted: string;
  placeholder: string;
  border: string;
  primary: string;
  /** Tinte suave del primario (fondos de iconos). */
  primarySoft: string;
  onPrimary: string;
  /** Verde menta de la marca (corazón del logo). */
  accent: string;
  success: string;
  danger: string;
  shadow: string;
  /** Formas decorativas del fondo de autenticación. */
  decoration: {
    blob: string;
    circle: string;
    circleSoft: string;
    dot: string;
  };
};

export type AppTheme = {
  mode: 'light' | 'dark';
  colors: ThemeColors;
};

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: {
    background: '#F5F8FD',
    gradient: ['#E8F1FE', '#F9FBFF'],
    surface: '#FFFFFF',
    surfaceMuted: '#EFF4FA',
    text: '#0F1B3D',
    textMuted: '#64748B',
    placeholder: '#94A3B8',
    border: '#E3EAF4',
    primary: '#2563EB',
    primarySoft: '#E3EEFF',
    onPrimary: '#FFFFFF',
    accent: '#34D3A8',
    success: '#1F9D63',
    danger: '#DC2626',
    shadow: '#1E3A8A',
    decoration: {
      blob: 'rgba(147, 197, 253, 0.28)',
      circle: 'rgba(96, 165, 250, 0.32)',
      circleSoft: 'rgba(147, 197, 253, 0.35)',
      dot: '#BCD0EA',
    },
  },
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: {
    background: '#0A1224',
    gradient: ['#0C1733', '#070D1C'],
    surface: '#111C33',
    surfaceMuted: '#0F1A2F',
    text: '#EAF0FC',
    textMuted: '#94A3BE',
    placeholder: '#6B7C99',
    border: '#1F2D48',
    primary: '#3B82F6',
    primarySoft: '#14284F',
    onPrimary: '#FFFFFF',
    accent: '#34D3B0',
    success: '#34C58A',
    danger: '#F87171',
    shadow: '#000000',
    decoration: {
      blob: 'rgba(37, 99, 235, 0.16)',
      circle: 'rgba(59, 130, 246, 0.26)',
      circleSoft: 'rgba(59, 130, 246, 0.16)',
      dot: '#2A3C5E',
    },
  },
};
