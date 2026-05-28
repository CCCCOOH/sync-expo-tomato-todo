import type { Config } from 'tailwindcss';

const config: Config = {
  presets: [require('nativewind/preset')],
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // MD3 Primary (dark theme defaults)
        primary: '#D0BCFF',
        'on-primary': '#381E72',
        'primary-container': '#4F378B',
        'on-primary-container': '#EADDFF',

        // MD3 Secondary
        secondary: '#CCC2DC',
        'on-secondary': '#332D41',
        'secondary-container': '#4A4458',
        'on-secondary-container': '#E8DEF8',

        // MD3 Tertiary
        tertiary: '#EFB8C8',
        'on-tertiary': '#492532',
        'tertiary-container': '#633B48',
        'on-tertiary-container': '#FFD8E4',

        // MD3 Error
        error: '#F2B8B5',
        'on-error': '#601410',
        'error-container': '#8C1D18',
        'on-error-container': '#F9DEDC',

        // MD3 Surface (dark theme)
        surface: '#1C1B1F',
        'on-surface': '#E6E1E5',
        'surface-variant': '#49454F',
        'on-surface-variant': '#CAC4D0',
        'surface-dim': '#141316',
        'surface-bright': '#3B383E',
        'surface-container-lowest': '#0F0D13',
        'surface-container-low': '#1C1B1F',
        'surface-container': '#201F24',
        'surface-container-high': '#2B292E',
        'surface-container-highest': '#363439',

        // MD3 Outline
        outline: '#938F99',
        'outline-variant': '#49454F',

        // MD3 Inverse
        'inverse-surface': '#E6E1E5',
        'inverse-on-surface': '#313033',
        'inverse-primary': '#6750A4',
      },
      fontFamily: {
        sans: ['System'],
        mono: ['monospace'],
      },
      fontSize: {
        'display-lg': ['57px', { lineHeight: '64px', letterSpacing: '-0.25px' }],
        'display-md': ['45px', { lineHeight: '52px' }],
        'display-sm': ['36px', { lineHeight: '44px' }],
        'headline-lg': ['32px', { lineHeight: '40px' }],
        'headline-md': ['28px', { lineHeight: '36px' }],
        'headline-sm': ['24px', { lineHeight: '32px' }],
        'title-lg': ['22px', { lineHeight: '28px' }],
        'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0.15px' }],
        'title-sm': ['14px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.5px' }],
        'label-sm': ['11px', { lineHeight: '16px', letterSpacing: '0.5px' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0.5px' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0.25px' }],
        'body-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.4px' }],
      },
      borderRadius: {
        'none': '0px',
        'xs': '4px',
        'sm': '8px',
        'md': '12px',
        'lg': '16px',
        'xl': '28px',
        'full': '9999px',
      },
      spacing: {
        '0': '0px',
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
        '16': '64px',
        '20': '80px',
      },
    },
  },
  plugins: [],
};

export default config;
