/**
 * Theme & Status Colors
 *
 * Central color definitions matching Vuetify theme status colors.
 * Import this file to use consistent colors across Portal components.
 */

export const colors = {
  // Primary & Secondary Colors
  primary: '#1B4F5F',
  'primary-darken-1': '#1b7692',
  secondary: '#1B4F5F',
  'secondary-darken-1': '#1B4F5F',

  // UI Colors
  background: '#fffbf5',
  surface: '#ffffff',
  border: '#e7e5e4',

  // Semantic / Status Colors
  error: '#ec1e25',
  info: '#317cbf',
  success: '#16a34a',
  warning: '#f59e0b',

  // Text Colors
  text: '#1c1917',
} as const

export type ColorKey = keyof typeof colors;

/**
 * Get a color value by its key
 * @param key - The color key
 * @returns The hex color value
 */
export function getColor(key: ColorKey): string {
  return colors[key]
}

/**
 * Get RGB values from hex color
 * @param hex - Hex color value
 * @returns RGB object with r, g, b values
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  
  return result
    ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16),
    }
    : null
}

/**
 * Get RGBA string from hex color with opacity
 * @param hex - Hex color value
 * @param alpha - Opacity value (0-1)
 * @returns RGBA string
 */
export function hexToRgba(hex: string, alpha: number = 1): string {
  const rgb = hexToRgb(hex)
  
  return rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})` : hex
}

/**
 * Color palette with additional shades and semantic mappings
 */
export const colorPalette = {
  primary: {
    main: colors.primary,
    dark: colors['primary-darken-1'],
    opacity: (alpha: number) => hexToRgba(colors.primary, alpha),
  },
  secondary: {
    main: colors.secondary,
    dark: colors['secondary-darken-1'],
    opacity: (alpha: number) => hexToRgba(colors.secondary, alpha),
  },
  semantic: {
    error: colors.error,
    info: colors.info,
    success: colors.success,
    warning: colors.warning,
  },
  text: {
    primary: colors.text,
    white: '#ffffff',
  },
}

export default colors
