import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';

const rgb = (varName: string) => `rgb(var(${varName}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Semantic aliases (used across Doctor & Patient portals via scoped CSS variables)
        success: rgb('--pa-success'),
        'on-success': rgb('--pa-on-success'),
        'success-container': rgb('--pa-success-container'),
        'on-success-container': rgb('--pa-on-success-container'),
        warning: rgb('--pa-warning'),
        'on-warning': rgb('--pa-on-warning'),
        'warning-container': rgb('--pa-warning-container'),
        'on-warning-container': rgb('--pa-on-warning-container'),
        'teal-soft': rgb('--pa-teal-soft'),
        'on-teal-soft': rgb('--pa-on-teal-soft'),
        'navy-soft': rgb('--pa-navy-soft'),
        'on-navy-soft': rgb('--pa-on-navy-soft'),

        // Stitch light-* tokens mapped dynamically to active portal variables
        'light-primary': rgb('--pa-primary'),
        'light-on-primary': rgb('--pa-on-primary'),
        'light-primary-container': rgb('--pa-primary-container'),
        'light-on-primary-container': rgb('--pa-on-primary-container'),
        'light-secondary': rgb('--pa-secondary'),
        'light-on-secondary': rgb('--pa-on-secondary'),
        'light-secondary-container': rgb('--pa-secondary-container'),
        'light-on-secondary-container': rgb('--pa-on-secondary-container'),
        'light-tertiary': rgb('--pa-tertiary'),
        'light-on-tertiary': rgb('--pa-on-tertiary'),
        'light-tertiary-container': rgb('--pa-tertiary-container'),
        'light-on-tertiary-container': rgb('--pa-on-tertiary-container'),
        'light-error': rgb('--pa-error'),
        'light-on-error': rgb('--pa-on-error'),
        'light-error-container': rgb('--pa-error-container'),
        'light-on-error-container': rgb('--pa-on-error-container'),
        'light-success': rgb('--pa-success'),
        'light-on-success': rgb('--pa-on-success'),
        'light-success-container': rgb('--pa-success-container'),
        'light-on-success-container': rgb('--pa-on-success-container'),
        'light-warning': rgb('--pa-warning'),
        'light-on-warning': rgb('--pa-on-warning'),
        'light-warning-container': rgb('--pa-warning-container'),
        'light-on-warning-container': rgb('--pa-on-warning-container'),
        'light-background': rgb('--pa-background'),
        'light-on-background': rgb('--pa-on-background'),
        'light-surface': rgb('--pa-surface'),
        'light-surface-dim': rgb('--pa-surface-dim'),
        'light-surface-bright': rgb('--pa-surface-bright'),
        'light-surface-container-lowest': rgb('--pa-surface-container-lowest'),
        'light-surface-container-low': rgb('--pa-surface-container-low'),
        'light-surface-container': rgb('--pa-surface-container'),
        'light-surface-container-high': rgb('--pa-surface-container-high'),
        'light-surface-container-highest': rgb('--pa-surface-container-highest'),
        'light-on-surface': rgb('--pa-on-surface'),
        'light-surface-variant': rgb('--pa-surface-variant'),
        'light-on-surface-variant': rgb('--pa-on-surface-variant'),
        'light-outline': rgb('--pa-outline'),
        'light-outline-variant': rgb('--pa-outline-variant'),
        'light-inverse-surface': rgb('--pa-inverse-surface'),
        'light-inverse-on-surface': rgb('--pa-inverse-on-surface'),
        'light-inverse-primary': rgb('--pa-inverse-primary'),
        'light-shadow': rgb('--pa-shadow'),
        'light-scrim': rgb('--pa-scrim'),
      },
      borderRadius: {
        sm: 'var(--pa-radius-sm)',
        DEFAULT: 'var(--pa-radius-default)',
        md: 'var(--pa-radius-md)',
        lg: 'var(--pa-radius-lg)',
        xl: 'var(--pa-radius-xl)',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: 'var(--pa-space-section)',
        'page-margin': 'var(--pa-space-page-margin)',
      },
      fontFamily: {
        display: 'var(--pa-font-display)',
        headline: 'var(--pa-font-headline)',
        title: 'var(--pa-font-title)',
        body: 'var(--pa-font-body)',
        label: 'var(--pa-font-label)',
        mono: 'var(--pa-font-mono)',
      },
      fontSize: {
        'display-md': ['36px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-md-mobile': ['28px', { lineHeight: '34px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'display-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'display-lg-mobile': ['28px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '600' }],
        'headline-lg': [
          'var(--pa-text-headline-lg-size)',
          {
            lineHeight: 'var(--pa-text-headline-lg-lh)',
            letterSpacing: '-0.25px',
            fontWeight: 'var(--pa-text-headline-lg-weight)',
          },
        ],
        'headline-md': [
          'var(--pa-text-headline-md-size)',
          {
            lineHeight: 'var(--pa-text-headline-md-lh)',
            letterSpacing: '-0.1px',
            fontWeight: 'var(--pa-text-headline-md-weight)',
          },
        ],
        'headline-sm': [
          'var(--pa-text-headline-sm-size)',
          {
            lineHeight: 'var(--pa-text-headline-sm-lh)',
            fontWeight: 'var(--pa-text-headline-sm-weight)',
          },
        ],
        'title-lg': [
          'var(--pa-text-title-lg-size)',
          {
            lineHeight: 'var(--pa-text-title-lg-lh)',
            fontWeight: 'var(--pa-text-title-lg-weight)',
          },
        ],
        'title-md': [
          'var(--pa-text-title-md-size)',
          {
            lineHeight: 'var(--pa-text-title-md-lh)',
            fontWeight: 'var(--pa-text-title-md-weight)',
          },
        ],
        'body-lg': [
          'var(--pa-text-body-lg-size)',
          { lineHeight: 'var(--pa-text-body-lg-lh)', fontWeight: '400' },
        ],
        'body-md': [
          'var(--pa-text-body-md-size)',
          { lineHeight: 'var(--pa-text-body-md-lh)', fontWeight: '400' },
        ],
        'body-sm': [
          'var(--pa-text-body-sm-size)',
          { lineHeight: 'var(--pa-text-body-sm-lh)', fontWeight: '400' },
        ],
        'label-lg': [
          'var(--pa-text-label-lg-size)',
          {
            lineHeight: 'var(--pa-text-label-lg-lh)',
            fontWeight: 'var(--pa-text-label-lg-weight)',
          },
        ],
        'label-md': [
          'var(--pa-text-label-md-size)',
          {
            lineHeight: 'var(--pa-text-label-md-lh)',
            letterSpacing: '0.2px',
            fontWeight: 'var(--pa-text-label-md-weight)',
          },
        ],
        'label-sm': [
          'var(--pa-text-label-sm-size)',
          {
            lineHeight: 'var(--pa-text-label-sm-lh)',
            letterSpacing: '0.3px',
            fontWeight: 'var(--pa-text-label-sm-weight)',
          },
        ],
        'mono-sm': ['12px', { lineHeight: '16px', fontWeight: '500' }],
        'mono-md': ['16px', { lineHeight: '24px', letterSpacing: '0.5px', fontWeight: '600' }],
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': 'var(--pa-duration-surface-enter)',
        'surface-exit': '150ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)',
      },
    },
  },
  plugins: [forms, containerQueries],
} satisfies Config;
