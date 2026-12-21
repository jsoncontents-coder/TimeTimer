import { useState, useEffect } from 'react';
import { DateField } from '../CalendarPicker';
import { fmt12 } from '../timefmt';
import TimeInput, { validTime } from '../TimeInput';
import StepsEditor from '../StepsEditor';
import { findClash, clashText, ymd, addDays, parse } from '../data';
import { Modal, View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native';
import { T } from '../theme';
import KeyboardScroll from '../KeyboardScroll';

const COLORS = ['#9C6ADE', '#E5617A', '#3BA6C9', '#F0A030', '#00C16E', '#5B7CFA'];
const STYLE_OPTS = [['default', 'Use setting'], ['alarm', 'Full-screen'], ['notification', 'Notification']];
const REPEATS = [['once', 'Once'], ['daily', 'Daily'], ['weekdays', 'Mon-Fri'], ['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks']];
const pad = (n) => String(n).padStart(2, '0');
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fresh = (date) => {
  const n = new Date();
  const s = new Date(n.getTime() + 600000);
  const e = new Date(n.getTime() + 4200000);
  return {
    subject: '', type: 'Personal', room: '', teacher: '',
    start: hm(s), end: e.getDate() === s.getDate() ? hm(e) : '00:00',
    repeat: 'once', color: COLORS[0], style: 'default', steps: [],
    date: date < ymd(new Date()) ? ymd(new Date()) : date,
  };
};

export default function AddClass({ st, visible, date, edit, onClose, onSave }) {
  const [f, setF] = useState(fresh(date));
  const [err, setErr] = useState('');
  const [showColors, setShowColors] = useState(false);
  useEffect(() => {
    if (visible) { setF(edit ? { ...edit, steps: edit.steps || [], end: edit.noEnd ? '' : edit.end === '24:00' ? '00:00' : edit.end } : fresh(date)); setErr(''); setShowColors(false); }
  }, [visible]);
  const set = (k) => (v) => { setF({ ...f, [k]: v }); setErr(''); };
  const save = () => {
    if (!f.subject.trim()) return setErr('Enter a subject');
    if (!validTime(f.start)) return setErr('Enter a valid start time, like 0830 or 8:30 pm');
    const todayS = ymd(new Date());
    const nowD = new Date();
    const nowM = nowD.getHours() * 60 + nowD.getMinutes();
    const sm = Number(f.start.slice(0, 2)) * 60 + Number(f.start.slice(3, 5));
    let date2 = f.date;
    if (!edit) {
      if (date2 < todayS) return setErr('That date has already passed. Pick today or a later date.');
      if (f.start === '00:00' && date2 === todayS) date2 = addDays(todayS, 1);
      else if (date2 === todayS && sm < nowM) return setErr('That start time has already passed today. Pick a later time.');
    }
    const hasEnd = validTime(f.end);
    const endV = hasEnd && f.end === '00:00' && f.start !== '00:00' ? '24:00' : f.end;
    if (hasEnd && endV <= f.start) return setErr('The end time must be after the start time');
    const item = { ...f, date: date2, end: hasEnd ? endV : f.start, noEnd: !hasEnd };
    const base = edit ? { ...st, classes: st.classes.filter((x) => x.id !== edit.id) } : st;
    const k = findClash(base, item);
    if (k) return setErr(clashText(k, fmt12));
    if (date2 !== f.date) Alert.alert('Midnight starts a new day', 'Added for ' + parse(date2).toDateString() + '.');
    onSave({ ...item, subject: f.subject.trim(), id: edit ? edit.id : String(Date.now()), skip: edit ? edit.skip || [] : [] });
  };
  const input = (k, label, ph) => (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput style={s.input} value={f[k]} placeholder={ph} placeholderTextColor="#999" onChangeText={set(k)} />
    </View>
  );
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardScroll active={visible} style={s.root} contentContainerStyle={{ padding: 20, paddingTop: 50 }}>
        <Text style={s.h}>{edit ? 'Edit activity' : 'Add activity'}</Text>
        {input('subject', 'Title', 'Morning run')}
        {input('type', 'Type', 'Work, Meal, Exercise')}
        {input('room', 'Place (optional)', 'Gym')}
        {input('teacher', 'With (optional)', 'Amina')}
        <DateField label="Date" value={f.date} onChange={set('date')} minDate={edit ? undefined : ymd(new Date())} />
        <TimeInput label="Start" value={f.start} onChange={set('start')} />
        <TimeInput label="End (optional)" value={f.end} onChange={set('end')} />
        <Text style={s.label}>Repeat</Text>
        <View style={s.row}>
          {REPEATS.map(([k, t]) => (
            <Pressable key={k} style={[s.chip, f.repeat === k && { backgroundColor: T.g }]} onPress={() => set('repeat')(k)}>
              <Text style={{ color: f.repeat === k ? '#fff' : '#333' }}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ height: 14 }} />
        <StepsEditor steps={f.steps || []} onChange={(v) => set('steps')(v)} />
        <Text style={[s.label, { marginTop: 14 }]}>Reminder style</Text>
        <View style={s.row}>
          {STYLE_OPTS.map(([k, t]) => (
            <Pressable key={k} style={[s.chip, (f.style || 'default') === k && { backgroundColor: T.g }]} onPress={() => set('style')(k)}>
              <Text style={{ color: (f.style || 'default') === k ? '#fff' : '#333' }}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setShowColors((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, marginBottom: 6 }}>
          <Text style={[s.label, { marginBottom: 0 }]}>Color</Text>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: f.color }} />
          <Text style={{ marginLeft: 'auto', color: T.g, fontWeight: '600' }}>{showColors ? 'Hide colors' : 'Change color'}</Text>
        </Pressable>
        {showColors && (
          <View style={s.row}>
            {COLORS.map((c) => (
              <Pressable key={c} onPress={() => set('color')(c)} style={[s.swatch, { backgroundColor: c }, f.color === c && s.picked]} />
            ))}
          </View>
        )}
        {!!err && <Text style={s.err}>{err}</Text>}
        <View style={[s.row, { marginTop: 24 }]}>
          <Pressable style={[s.btn, { backgroundColor: '#E5E5E5' }]} onPress={onClose}><Text>Cancel</Text></Pressable>
          <Pressable style={[s.btn, { backgroundColor: T.g }]} onPress={save}><Text style={{ color: '#fff', fontWeight: '600' }}>{edit ? 'Save changes' : 'Save'}</Text></Pressable>
        </View>
      </KeyboardScroll>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  h: { fontSize: 24, fontWeight: '600', marginBottom: 18 },
  label: { fontSize: 13, color: '#777', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, fontSize: 16, color: '#222', backgroundColor: '#fff' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#EEE' },
  on: { backgroundColor: '#00C16E' },
  swatch: { width: 34, height: 34, borderRadius: 17 },
  picked: { borderWidth: 3, borderColor: '#222' },
  err: { color: '#D33', marginTop: 14 },
  btn: { flex: 1, alignItems: 'center', padding: 14, borderRadius: 12 },
});
