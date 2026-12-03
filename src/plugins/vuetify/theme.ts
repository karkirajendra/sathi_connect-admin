import type { ThemeDefinition } from 'vuetify'

// SathiConnect cohesive teal & emerald palette
export const staticPrimaryColor = '#0F766E' // SathiConnect deep teal
export const staticPrimaryDarkenColor = '#115E59'
export const staticSecondaryColor = '#166534' // Forest emerald
export const staticSecondaryDarkenColor = '#14532D'

export const themes: Record<string, ThemeDefinition> = {
  light: {
    dark: false,
    colors: {
      // Primary Colors
      'primary': staticPrimaryColor,
      'on-primary': '#ffffff',
      'primary-darken-1': staticPrimaryDarkenColor,

      // Secondary Colors
      'secondary': staticSecondaryColor,
      'secondary-darken-1': staticSecondaryDarkenColor,
      'on-secondary': '#ffffff',

      // Accent Color
      'accent': '#6366f1',
      'accent-darken-1': '#4f46e5',
      'on-accent': '#ffffff',

      // Status Colors
      'success': '#16a34a',
      'success-darken-1': '#15803d',
      'info': '#0284c7',
      'info-darken-1': '#0369a1',
      'warning': '#d97706',
      'warning-darken-1': '#b45309',
      'error': '#dc2626',
      'error-darken-1': '#b91c1c',
      'on-success': '#ffffff',
      'on-info': '#ffffff',
      'on-warning': '#ffffff',
      'on-error': '#ffffff',

      // Background & Surface (Crisp mineral alabaster)
      'background': '#f4f7f6',
      'on-background': '#141d1b',
      'surface': '#ffffff',
      'on-surface': '#141d1b',

      // Grey Scale
      'grey-50': '#f8faf9',
      'grey-100': '#f1f5f4',
      'grey-200': '#e2e8e6',
      'grey-300': '#cbd5d2',
      'grey-400': '#94a39f',
      'grey-500': '#647470',
      'grey-600': '#475552',
      'grey-700': '#33413e',
      'grey-800': '#1e2927',
      'grey-900': '#141d1b',

      // Custom Colors
      'perfect-scrollbar-thumb': '#cbd5d2',
      'skin-bordered-background': '#ffffff',
      'skin-bordered-surface': '#ffffff',
      'expansion-panel-text-custom-bg': '#f8faf9',
      'track-bg': '#e5ecea',
      'chat-bg': '#f4f7f6',
    },

    variables: {
      'code-color': '#0f766e',
      'overlay-scrim-background': '#0f1715',
      'tooltip-background': '#1e2927',
      'overlay-scrim-opacity': 0.52,
      'hover-opacity': 0.04,
      'focus-opacity': 0.1,
      'selected-opacity': 0.08,
      'activated-opacity': 0.14,
      'pressed-opacity': 0.12,
      'dragged-opacity': 0.1,
      'disabled-opacity': 0.4,
      'border-color': '#141d1b',
      'border-opacity': 0.1,
      'table-header-color': '#f5f8f7',
      'high-emphasis-opacity': 0.92,
      'medium-emphasis-opacity': 0.68,

      // Shadows
      'shadow-color': '#0f1715',
      'shadow-xs-opacity': '0.08',
      'shadow-sm-opacity': '0.10',
      'shadow-md-opacity': '0.12',
      'shadow-lg-opacity': '0.15',
      'shadow-xl-opacity': '0.18',
    },
  },

  dark: {
    dark: true,
    colors: {
      // Primary Colors (Luminous SathiConnect Teal for dark mode)
      'primary': '#2dd4bf',
      'on-primary': '#042f2e',
      'primary-darken-1': '#14b8a6',

      // Secondary Colors (Emerald)
      'secondary': '#34d399',
      'secondary-darken-1': '#10b981',
      'on-secondary': '#022c22',

      // Accent Color
      'accent': '#818cf8',
      'accent-darken-1': '#6366f1',
      'on-accent': '#ffffff',

      // Status Colors
      'success': '#4ade80',
      'success-darken-1': '#22c55e',
      'on-success': '#052e16',
      'info': '#38bdf8',
      'info-darken-1': '#0ea5e9',
      'on-info': '#082f49',
      'warning': '#fbbf24',
      'warning-darken-1': '#f59e0b',
      'on-warning': '#451a03',
      'error': '#f87171',
      'error-darken-1': '#ef4444',
      'on-error': '#450a0a',

      // Background & Surface (Deep Slate-Teal Obsidian)
      'background': '#0b1215',
      'on-background': '#eef4f3',
      'surface': '#131d21',
      'on-surface': '#eef4f3',

      // Grey Scale
      'grey-50': '#131d21',
      'grey-100': '#1b282d',
      'grey-200': '#26363c',
      'grey-300': '#374c54',
      'grey-400': '#6b828a',
      'grey-500': '#94a8af',
      'grey-600': '#bccacc',
      'grey-700': '#dce5e6',
      'grey-800': '#eef4f3',
      'grey-900': '#ffffff',

      // Custom Colors
      'perfect-scrollbar-thumb': '#2c3d44',
      'skin-bordered-background': '#131d21',
      'skin-bordered-surface': '#131d21',
      'expansion-panel-text-custom-bg': '#1b282d',
      'track-bg': '#1e2c31',
      'chat-bg': '#0b1215',
    },

    variables: {
      'code-color': '#5eead4',
      'overlay-scrim-background': '#05090b',
      'tooltip-background': '#eef4f3',
      'overlay-scrim-opacity': 0.6,
      'hover-opacity': 0.05,
      'focus-opacity': 0.12,
      'selected-opacity': 0.1,
      'activated-opacity': 0.18,
      'pressed-opacity': 0.14,
      'dragged-opacity': 0.1,
      'disabled-opacity': 0.4,
      'border-color': '#e2f1ef',
      'border-opacity': 0.1,
      'table-header-color': '#182429',
      'high-emphasis-opacity': 0.92,
      'medium-emphasis-opacity': 0.7,

      // Shadows
      'shadow-color': '#020608',
      'shadow-xs-opacity': '0.24',
      'shadow-sm-opacity': '0.28',
      'shadow-md-opacity': '0.32',
      'shadow-lg-opacity': '0.36',
      'shadow-xl-opacity': '0.40',
    },
  },
}

export default themes
