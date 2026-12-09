/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        pillar: {
          ambition: '#6D28D9',     // Ambition - Royal Purple
          'ambition-hover': '#5B21B6',
          'ambition-light': '#EDE9FE',
          belief: '#B91C1C',       // Self-Belief - Crimson Red
          'belief-hover': '#991B1B',
          'belief-light': '#FEE2E2',
          hardwork: '#D97706',     // Hard Work - Amber Gold
          'hardwork-hover': '#B45309',
          'hardwork-light': '#FEF3C7',
          discipline: '#172554',   // Discipline - Midnight Navy
          'discipline-light': '#DBEAFE',
        },
        calm: {
          bg: '#F4F6FB',           // Crisp Cool Slate Canvas
          ivory: '#F8FAFC',        // Subtle light surface
          card: '#FFFFFF',         // Pure White card surfaces
          navy: '#172554',         // Discipline Deep Midnight Navy
          purple: '#6D28D9',       // Ambition Royal Purple
          'purple-hover': '#5B21B6',
          'purple-light': '#EDE9FE',
          border: '#DCE3F0',       // Crisp slate-navy border
          'border-light': '#E2E8F0',
          sage: '#6D28D9',         // Main accent updated to Ambition Purple
          'sage-dark': '#172554',  // Dark headings updated to Discipline Navy
          'sage-hover': '#5B21B6',
          mint: '#EDE9FE',         // Light badge background
          'mint-light': '#F5F3FF',
          'pale-blue': '#DBEAFE',
          lavender: '#EDE9FE',
          beige: '#FEF3C7',
          charcoal: '#172554',
          muted: '#475569',        // Balanced slate grey
          'muted-light': '#64748B',
          correct: '#16A34A',      // Accessible green
          'correct-light': '#DCFCE7',
          warning: '#D97706',      // Hard Work Amber
          'warning-light': '#FEF3C7',
          danger: '#B91C1C',       // Self-Belief Crimson
          'danger-light': '#FEE2E2'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(38, 61, 50, 0.05), 0 2px 6px -1px rgba(38, 61, 50, 0.03)',
        'soft-lg': '0 10px 30px -4px rgba(38, 61, 50, 0.08), 0 4px 10px -2px rgba(38, 61, 50, 0.04)',
        'soft-hover': '0 14px 34px -4px rgba(38, 61, 50, 0.12), 0 6px 14px -2px rgba(38, 61, 50, 0.06)'
      },
      animation: {
        'wave-slow': 'wave 12s ease-in-out infinite',
        'float-gentle': 'floatGentle 6s ease-in-out infinite',
        'float-reverse': 'floatReverse 7s ease-in-out infinite',
        'fade-in': 'fadeIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'page-enter': 'pageEnter 0.48s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'marquee': 'marquee 28s linear infinite',
        'shimmer': 'shimmer 3s linear infinite',
        'scanline': 'scanline 3.2s ease-in-out infinite',
        'pulse-ring': 'pulseRing 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite'
      },
      keyframes: {
        wave: {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-14px) scale(1.03)' }
        },
        floatGentle: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' }
        },
        floatReverse: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(8px)' }
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        pageEnter: {
          '0%': { opacity: '0', transform: 'translateY(14px) scale(0.99)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' }
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' }
        },
        scanline: {
          '0%': { transform: 'translateY(-10%)', opacity: '0' },
          '15%': { opacity: '0.8' },
          '85%': { opacity: '0.8' },
          '100%': { transform: 'translateY(110%)', opacity: '0' }
        },
        pulseRing: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.75' },
          '50%': { transform: 'scale(1.12)', opacity: '0.25' }
        }
      }
    },
  },
  plugins: [],
}
