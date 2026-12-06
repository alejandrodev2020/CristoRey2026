/**
 * Familias de fuente. En Android el nombre es el del archivo en
 * android/app/src/main/assets/fonts (sin extensión). No combinar con `fontWeight`:
 * cada peso es un archivo distinto y el sistema simularía un negrita encima.
 */
export const fonts = {
  regular: 'Poppins-Regular',
  medium: 'Poppins-Medium',
  semibold: 'Poppins-SemiBold',
  bold: 'Poppins-Bold',
} as const;

export const fontSizes = {
  title: 22,
  subtitle: 14,
  label: 14,
  body: 14,
  button: 17,
  small: 12,
  tiny: 10,
} as const;

export const radius = {
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;
