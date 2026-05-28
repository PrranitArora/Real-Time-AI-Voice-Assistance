/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Translucent glass surfaces; alpha is driven at runtime by the
        // --surface-alpha CSS variable (controlled by the Settings opacity slider).
        bg: 'rgb(15 17 21 / calc(var(--surface-alpha, 0.6) * 0.85))',
        panel: 'rgb(23 26 33 / var(--surface-alpha, 0.6))',
        accent: '#4f8cff',
        warn: '#ffb020',
        danger: '#ff5d5d',
        ok: '#3ecf8e'
      }
    }
  },
  plugins: []
}
