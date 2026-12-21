import { useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, G } from '../ui';
import { DateField } from '../CalendarPicker';
import { fmt12 } from '../timefmt';
import TimeInput, { validTime } from '../TimeInput';
import ActionSheet from '../ActionSheet';
import StepsEditor, { StepList } from '../StepsEditor';
import { ymd, parse, addDays, findClash, clashText, bumpHabit, stepsDone, toggleStep } from '../data';
import { atLimit, askUpgrade } from '../plus';
import { T } from '../theme';
import KeyboardScroll from '../KeyboardScroll';
import { tickBlock } from '../learnRule';
import { toast } from '../Toast';

const REPEATS = [['once', 'Once'], ['daily', 'Daily'], ['weekdays', 'Mon-Fri'], ['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks']];
const STYLE_OPTS = [['default', 'Use setting'], ['alarm', 'Full-screen'], ['notification', 'Notification']];
const hm = () => { const n = new Date(Date.now() + 600000); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };
const rep = (x) => !!x.repeat && x.repeat !== 'once';
const repName = (k) => (REPEATS.find((r) => r[0] === k) || ['', ''])[1];

export default function Tasks({ st, update }) {
  const sv = useRef(null);
  const [text, setText] = useState('');
  const [rem, setRem] = useState(false);
  const [date, setDate] = useState(ymd(new Date()));
  const [time, setTime] = useState(hm());
  const [repeat, setRepeat] = useState('once');
  const [until, setUntil] = useState('');
  const [style, setStyle] = useState('default');
  const [steps, setSteps] = useState([]);
  const [err, setErr] = useState('');
  const [editId, setEditId] = useState(null);
  const [menu, setMenu] = useState(null);
  const today = ymd(new Date());
  const isDone = (x) => (rep(x) ? (x.doneDays || []).includes(today) : x.done);
  const reset = () => { setText(''); setRem(false); setRepeat('once'); setUntil(''); setStyle('default'); setSteps([]); setErr(''); setEditId(null); };
  const toggleRem = () => { setDate(ymd(new Date())); setTime(hm()); setRepeat('once'); setUntil(''); setStyle('default'); setErr(''); setRem(!rem); };
  const add = () => {
    const t = text.trim();
    if (!t) return setErr('Enter a task');
    if (!editId && atLimit(st, 'tasks')) return askUpgrade('limit', 'tasks');
    const untilV = until === '00:00' && time !== '00:00' ? '24:00' : until;
    let dueDate = date;
    if (rem) {
      if (!validTime(time)) return setErr('Enter a valid time, like 0830 or 8:30 pm');
      const others = { ...st, tasks: st.tasks.filter((x) => x.id !== editId) };
      if (untilV && untilV <= time) return setErr('The end time must be after the start time');
      if (!editId) {
        const td = ymd(new Date());
        const nd = new Date();
        const nowM = nd.getHours() * 60 + nd.getMinutes();
        const tm = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
        if (dueDate < td) return setErr('That date has already passed. Pick today or a later date.');
        if (time === '00:00' && dueDate === td) dueDate = addDays(td, 1);
        else if (dueDate === td && tm < nowM) return setErr('That time has already passed today. Pick a later time.');
      }
      const k = findClash(others, { date: dueDate, start: time, end: untilV || time, repeat });
      if (k) return setErr(clashText(k, fmt12));
    }
    const due = rem ? { date: dueDate, time } : null;
    if (rem && dueDate !== date) Alert.alert('Midnight starts a new day', 'Scheduled for ' + parse(dueDate).toDateString() + '.');
    const ends = rem && untilV && untilV > time ? untilV : null;
    if (editId) {
      update({ tasks: st.tasks.map((x) => (x.id === editId ? { ...x, text: t, due, until: ends, style, steps, repeat: rem ? repeat : 'once' } : x)) });
    } else {
      update({
        tasks: [...st.tasks, { id: String(Date.now()), text: t, done: false, doneDays: [], due, until: ends, style, steps, repeat: rem ? repeat : 'once' }],
        habits: bumpHabit(st, 't', { text: t, due, until: ends, repeat: rem ? repeat : 'once' }),
      });
    }
    reset();
  };
  const startEdit = (x) => {
    setEditId(x.id); setText(x.text); setErr(''); setSteps(x.steps || []);
    if (x.due) { setRem(true); setDate(x.due.date); setTime(x.due.time); setUntil(x.until === '24:00' ? '00:00' : (x.until || '')); setStyle(x.style || 'default'); setRepeat(x.repeat || 'once'); }
    else { setRem(false); setRepeat('once'); setUntil(''); setStyle('default'); }
    sv.current?.scrollTo({ y: 0, animated: true });
  };
  const flip = (id) => update({ tasks: st.tasks.map((x) => {
    if (x.id !== id) return x;
    if (!rep(x)) return { ...x, done: !x.done };
    const d = x.doneDays || [];
    return { ...x, doneDays: d.includes(today) ? d.filter((y) => y !== today) : [...d, today] };
  }) });
  const toggle = (id) => {
    const t = st.tasks.find((y) => y.id === id);
    const b = t && t.due && tickBlock(st, t.due.time, rep(t) ? today : t.due.date, isDone(t));
    if (b) return toast(b);
    return flip(id);
  };
  const askDelete = (x) => Alert.alert(x.text, 'Delete this task?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { if (editId === x.id) reset(); update({ tasks: st.tasks.filter((y) => y.id !== x.id) }); } },
  ]);
  const askDeleteAll = () => Alert.alert('Delete all tasks?', 'This deletes all ' + st.tasks.length + ' tasks. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete all', style: 'destructive', onPress: () => { reset(); update({ tasks: [] }); } },
  ]);
  const actions = menu ? [
    { label: 'Edit', icon: 'create-outline', onPress: () => startEdit(menu) },
    { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => askDelete(menu) },
    { label: 'Delete all tasks', icon: 'trash-bin-outline', danger: true, onPress: askDeleteAll },
  ] : [];
  return (
    <View style={{ flex: 1, backgroundColor: '#EEE' }}>
      <Header title="Tasks" />
      <KeyboardScroll ref={sv} contentContainerStyle={{ padding: 12 }}>
        <View style={{ backgroundColor: '#fff', padding: 12, marginBottom: 12 }}>
          {!!editId && <Text style={{ color: T.g, fontWeight: '600', marginBottom: 8 }}>Editing task</Text>}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput style={{ flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, fontSize: 16, color: '#222', backgroundColor: '#fff' }}
              value={text} onChangeText={(v) => { setText(v); setErr(''); }} placeholder="Add a task" placeholderTextColor="#999" onSubmitEditing={add} />
            <Pressable onPress={add} style={{ backgroundColor: T.g, borderRadius: 10, width: 46, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={editId ? 'checkmark' : 'add'} size={26} color="#fff" />
            </Pressable>
          </View>
          <Pressable onPress={toggleRem} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 10 }}>
            <Ionicons name={rem ? 'notifications' : 'notifications-outline'} size={22} color={rem ? T.g : '#888'} />
            <Text style={{ color: rem ? T.g : '#666', fontWeight: '600' }}>{rem ? 'Reminder on' : 'Set a reminder'}</Text>
          </Pressable>
          {rem && (
            <>
              <DateField label="Date" value={date} onChange={(v) => { setDate(v); setErr(''); }} minDate={editId ? undefined : today} />
              <TimeInput label="Time" value={time} onChange={(v) => { setTime(v); setErr(''); }} />
              <TimeInput label="Ends at (optional)" value={until} onChange={(v) => { setUntil(v); setErr(''); }} />
              <Text style={{ fontSize: 13, color: '#777', marginTop: 4, marginBottom: 6 }}>Reminder style</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                {STYLE_OPTS.map(([k, t]) => (
                  <Pressable key={k} onPress={() => { setStyle(k); setErr(''); }}
                    style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: style === k ? T.g : '#EEE' }}>
                    <Text style={{ color: style === k ? '#fff' : '#333' }}>{t}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={{ fontSize: 13, color: '#777', marginTop: 4, marginBottom: 6 }}>Repeat</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {REPEATS.map(([k, t]) => (
                  <Pressable key={k} onPress={() => { setRepeat(k); setErr(''); }}
                    style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: repeat === k ? T.g : '#EEE' }}>
                    <Text style={{ color: repeat === k ? '#fff' : '#333' }}>{t}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          <StepsEditor steps={steps} onChange={setSteps} />
          {!!err && <Text style={{ color: '#D33', marginTop: 12 }}>{err}</Text>}
          {!!editId && <Pressable onPress={reset}><Text style={{ color: '#D33', marginTop: 12 }}>Cancel editing</Text></Pressable>}
        </View>
        {st.tasks.length === 0 && <Text style={{ textAlign: 'center', color: '#888', marginTop: 30 }}>No tasks yet.</Text>}
        {st.tasks.map((x) => (
          <Pressable key={x.id} onPress={() => toggle(x.id)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
            {!st.learnMode && <Ionicons name={isDone(x) ? 'checkbox' : 'square-outline'} size={24} color={isDone(x) ? T.g : '#999'} />}
            <View style={{ flex: 1 }}>
              <Text style={[{ fontSize: 16, color: '#222' }, isDone(x) && { textDecorationLine: 'line-through', color: '#999' }]}>{x.text}</Text>
              {!!x.due && <Text style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{rep(x) ? `Repeats ${repName(x.repeat).toLowerCase()}` : parse(x.due.date).toDateString()} · {fmt12(x.due.time)}{x.until ? ' - ' + fmt12(x.until) : ''}</Text>}
              <StepList steps={x.steps} done={stepsDone(st, x.id, rep(x) ? today : 'once')} onToggle={(sid) => update({ ticks: toggleStep(st, x.id, rep(x) ? today : 'once', sid) })} />
            </View>
            {!!st.learnMode && (() => {
              const done = isDone(x);
              let over = false;
              if (!done && x.due) {
                const e = x.until && x.until > x.due.time ? x.until : x.due.time;
                const em = Number(e.slice(0, 2)) * 60 + Number(e.slice(3, 5));
                const n = new Date();
                const nowM = n.getHours() * 60 + n.getMinutes();
                over = rep(x) ? nowM >= em : x.due.date < today || (x.due.date === today && nowM >= em);
              }
              return (
                <Pressable hitSlop={8} onPress={() => toggle(x.id)} style={{ alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={done ? 'checkbox' : 'square-outline'} size={28} color={done ? T.g : over ? '#F0A030' : '#B5BDB9'} />
                  {over && <Text style={{ fontSize: 10, fontWeight: '700', color: '#F0A030' }}>Confirm</Text>}
                </Pressable>
              );
            })()}
            <Pressable hitSlop={10} onPress={() => setMenu(x)}>
              <Ionicons name="ellipsis-vertical" size={22} color="#888" />
            </Pressable>
          </Pressable>
        ))}
        {st.tasks.length > 0 && <Text style={{ textAlign: 'center', color: '#AAA', fontSize: 12, marginTop: 8 }}>Tap to tick off, tap the dots to edit or delete</Text>}
      </KeyboardScroll>
      <ActionSheet visible={!!menu} title={menu ? menu.text : ''} actions={actions} onClose={() => setMenu(null)} />
    </View>
  );
}
