import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: { colors: { ink: '#0a1732', electric: '#2f80ff', mint: '#2dd4bf' } } },
  plugins: [],
};
export default config;
