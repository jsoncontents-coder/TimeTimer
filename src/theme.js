export const THEMES = {
  green: { g: '#00C16E', light: '#E6F9F0', dark: '#0B7A55' },
  blue: { g: '#3B82F6', light: '#E6EFFE', dark: '#1D4ED8' },
  purple: { g: '#9C6ADE', light: '#F1EAFB', dark: '#6D3FB5' },
  red: { g: '#E5617A', light: '#FDE9ED', dark: '#B83A55' },
  dark: { g: '#2B3A34', light: '#E4E9E6', dark: '#1C2421' },
};
export const THEME_NAMES = { green: 'Green', blue: 'Blue', purple: 'Purple', red: 'Red', dark: 'Dark' };
export const T = { ...THEMES.green, id: 'green' };
export const applyTheme = (id) => {
  const k = THEMES[id] ? id : 'green';
  Object.assign(T, THEMES[k]);
  T.id = k;
};
