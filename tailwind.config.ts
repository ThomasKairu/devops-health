import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ops: {
          ink: '#07111f',
          panel: '#0f1b2d',
          muted: '#94a9c9',
          line: '#223047',
          green: '#3ee7aa',
          amber: '#ffc857',
          red: '#ff5c7a',
          blue: '#6aa7ff'
        }
      },
      boxShadow: {
        glow: '0 24px 80px rgba(62, 231, 170, 0.16)'
      }
    }
  },
  plugins: []
};

export default config;
