import { requireNativeModule } from 'expo';

const Native = requireNativeModule('TimerAlarm');
let mode = 'auto';
let cache = { at: 0, v: false };

export const setTimeFormat = (m) => { mode = m || 'auto'; };
export const phoneIs24 = () => {
  const n = Date.now();
  if (n - cache.at > 2000) {
    let v = false;
    try { v = !!Native.is24(); } catch (e) {}
    cache = { at: n, v };
  }
  return cache.v;
};
export const use24 = () => mode === '24' || (mode === 'auto' && phoneIs24());
export const fmt12 = (t) => {
  if (!t) return '';
  const [h0, m] = t.split(':').map(Number);
  const h = h0 === 24 ? 0 : h0;
  const mm = String(m).padStart(2, '0');
  return use24() ? String(h).padStart(2, '0') + ':' + mm : (h % 12 || 12) + ':' + mm + ' ' + (h < 12 ? 'AM' : 'PM');
};
