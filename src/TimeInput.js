import { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { fmt12, use24 } from './timefmt';

export const parseTime = (raw) => {
  const s = String(raw || '').toLowerCase().replace(/\s+/g, '').replace(/(\d)\.(\d)/g, '$1:$2').replace(/\./g, '');
  const m = s.match(/^(\d{1,2}):?(\d{2})?(a|p|am|pm)?$/);
  if (!m) return '';
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  const ap = m[3];
  if (min > 59) return '';
  if (ap) {
    if (h < 1 || h > 12) return '';
    if (ap[0] === 'p' && h < 12) h += 12;
    if (ap[0] === 'a' && h === 12) h = 0;
  } else if (h > 23) return '';
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
};
export const validTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '');

export default function TimeInput({ label, value, onChange }) {
  const [text, setText] = useState(validTime(value) ? fmt12(value) : '');
  const [ver, setVer] = useState(0);
  const focused = useRef(false);
  useEffect(() => {
    if (focused.current) return;
    const want = validTime(value) ? value : '';
    if (parseTime(text) !== want) { setText(want ? fmt12(want) : ''); setVer((n) => n + 1); }
  }, [value]);
  const parsed = parseTime(text);
  const bad = text.trim() !== '' && !parsed;
  const change = (t) => { setText(t); onChange(parseTime(t)); };
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 13, color: '#777', marginBottom: 6 }}>{label}</Text>
      <TextInput key={ver} value={text} onChangeText={change} autoCorrect={false}
        onFocus={() => { focused.current = true; }}
        onBlur={() => { focused.current = false; if (parsed) { setText(fmt12(parsed)); setVer((n) => n + 1); } }}
        placeholder={use24() ? 'Type a time, e.g. 0830 or 17:45' : 'Type a time, e.g. 0830 or 8:30 pm'} placeholderTextColor="#999"
        style={{ borderWidth: 1, borderColor: bad ? '#D33' : '#DDD', borderRadius: 10, padding: 10, fontSize: 16, color: '#222', backgroundColor: '#fff' }} />
      {bad ? <Text style={{ color: '#D33', fontSize: 12, marginTop: 4 }}>Not a valid time</Text>
        : parsed ? <Text style={{ color: '#999', fontSize: 12, marginTop: 4 }}>{parsed}</Text> : null}
    </View>
  );
}
