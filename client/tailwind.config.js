const token = (name) => `hsl(var(--${name}) / <alpha-value>)`;

/** Colours are defined once, as tokens in src/styles/index.css. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: token('background'),
        foreground: token('foreground'),
        surface: token('surface'),
        subtle: token('subtle'),
        muted: token('muted'),
        border: token('border'),
        input: token('input'),
        primary: { DEFAULT: token('primary'), hover: token('primary-hover'), soft: token('primary-soft') },
        success: { DEFAULT: token('success'), text: token('success-text'), soft: token('success-soft') },
        warning: { DEFAULT: token('warning'), text: token('warning-text'), soft: token('warning-soft') },
        destructive: { DEFAULT: token('destructive'), text: token('destructive-text'), soft: token('destructive-soft') },
        sidebar: { DEFAULT: token('sidebar'), muted: token('sidebar-muted') }
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace']
      },
      borderRadius: { badge: '6px', control: '8px', card: '10px' },
      boxShadow: { overlay: '0 16px 40px -12px rgb(25 34 51 / 0.28), 0 2px 6px rgb(25 34 51 / 0.08)' },
      transitionTimingFunction: { out: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      keyframes: {
        'fade-in': { from: { opacity: '0' } },
        'fade-out': { to: { opacity: '0' } },
        'page-in': { from: { opacity: '0', transform: 'translateY(4px)' } },
        'dialog-in': { from: { opacity: '0', transform: 'translate(-50%, -50%) scale(0.97)' } },
        'dialog-out': { to: { opacity: '0', transform: 'translate(-50%, -50%) scale(0.98)' } },
        'drawer-in': { from: { transform: 'translateX(100%)' } },
        'drawer-out': { to: { transform: 'translateX(100%)' } },
        'nav-in': { from: { transform: 'translateX(-100%)' } },
        'nav-out': { to: { transform: 'translateX(-100%)' } },
        'menu-in': { from: { opacity: '0', transform: 'scale(0.96)' } }
      },
      animation: {
        'fade-in': 'fade-in 160ms cubic-bezier(0.23, 1, 0.32, 1)',
        'fade-out': 'fade-out 120ms ease-out forwards',
        'page-in': 'page-in 160ms cubic-bezier(0.23, 1, 0.32, 1)',
        'dialog-in': 'dialog-in 160ms cubic-bezier(0.23, 1, 0.32, 1)',
        'dialog-out': 'dialog-out 120ms ease-out forwards',
        'drawer-in': 'drawer-in 240ms cubic-bezier(0.32, 0.72, 0, 1)',
        'drawer-out': 'drawer-out 160ms ease-out forwards',
        'nav-in': 'nav-in 240ms cubic-bezier(0.32, 0.72, 0, 1)',
        'nav-out': 'nav-out 160ms ease-out forwards',
        'menu-in': 'menu-in 140ms cubic-bezier(0.23, 1, 0.32, 1)'
      }
    }
  },
  plugins: []
};
