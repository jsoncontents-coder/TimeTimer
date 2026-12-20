import { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { use24 } from './timefmt';
import { T } from './theme';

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

// The colon is added by the app, so it can never be deleted. The person types digits only.
const show = (d) => (d.length <= 2 ? d : d.length === 3 ? d[0] + ':' + d.slice(1) : d.slice(0, 2) + ':' + d.slice(2));
const split = (value) => {
  if (!validTime(value)) return { digits: '', ap: 'am' };
  const h = Number(value.slice(0, 2));
  const mm = value.slice(3);
  if (use24()) return { digits: value.slice(0, 2) + mm, ap: 'am' };
  return { digits: String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0') + mm, ap: h >= 12 ? 'pm' : 'am' };
};
const compose = (digits, ap) => parseTime(show(digits) + (use24() ? '' : ap));

export default function TimeInput({ label, value, onChange }) {
  const init = split(value);
  const [digits, setDigits] = useState(init.digits);
  const [ap, setAp] = useState(init.ap);
  const focused = useRef(false);
  useEffect(() => {
    if (focused.current) return;
    const want = validTime(value) ? value : '';
    if (compose(digits, ap) !== want) { const s = split(want); setDigits(s.digits); setAp(s.ap); }
  }, [value]);
  const out = compose(digits, ap);
  const bad = digits !== '' && !out;
  const push = (d, a) => { setDigits(d); setAp(a); onChange(compose(d, a)); };
  const twelve = !use24();
  const chip = (k, t) => (
    <Pressable key={k} onPress={() => push(digits, k)} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: ap === k ? T.g : '#EEF1EF' }}>
      <Text style={{ fontWeight: '700', color: ap === k ? '#fff' : '#555' }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 13, color: '#777', marginBottom: 6 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput value={show(digits)} keyboardType="number-pad" maxLength={5} autoCorrect={false}
          onChangeText={(t) => push(t.replace(/\D/g, '').slice(0, 4), ap)}
          onFocus={() => { focused.current = true; }} onBlur={() => { focused.current = false; }}
          placeholder={twelve ? 'e.g. 8:30' : 'e.g. 17:45'} placeholderTextColor="#999"
          style={{ flex: 1, borderWidth: 1, borderColor: bad ? '#D33' : '#DDD', borderRadius: 10, padding: 10, fontSize: 16, color: '#222', backgroundColor: '#fff' }} />
        {twelve && <View style={{ flexDirection: 'row', gap: 6 }}>{chip('am', 'AM')}{chip('pm', 'PM')}</View>}
      </View>
      {bad ? <Text style={{ color: '#D33', fontSize: 12, marginTop: 4 }}>Not a valid time</Text>
        : out ? <Text style={{ color: '#999', fontSize: 12, marginTop: 4 }}>{out}</Text> : null}
    </View>
  );
}
