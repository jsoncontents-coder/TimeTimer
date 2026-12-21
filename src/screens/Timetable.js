import { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { classesFor, weekOf, addDays, parse, ymd, stepsDone, toggleStep, toggleItemDone } from '../data';
import { tickBlock } from '../learnRule';
import { toast } from '../Toast';
import { fmt12 } from '../timefmt';
import ActionSheet from '../ActionSheet';
import { CalendarModal } from '../CalendarPicker';
import { StepList } from '../StepsEditor';
import { T } from '../theme';

const G = '#00C16E';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`);
function useNow() {
  const [n, setN] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setN(new Date()), 15000); return () => clearInterval(i); }, []);
  return n;
}
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export default function Timetable({ st, update, date, setDate, onAdd, onEdit }) {
  const [edit, setEdit] = useState(false);
  const [menu, setMenu] = useState(null);
  const [cal, setCal] = useState(false);
  const now = useNow();
  const today = ymd(now);
  const nm = now.getHours() * 60 + now.getMinutes();
  const list = classesFor(st, date);
  const live = date === today ? list.find((c) => mins(c.start) <= nm && nm < mins(c.end)) : null;
  const next = date === today ? list.find((c) => mins(c.start) > nm) : null;
  const status = live ? `Now: ${live.subject} until ${fmt12(live.end)}` : next ? `Next: ${next.subject} in ${fmt(mins(next.start) - nm)}` : '';

  const askDelete = (c) => Alert.alert(c.subject, c.repeat !== 'once' ? 'Delete this activity and all its repeats?' : 'Delete this activity?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => update({ classes: st.classes.filter((x) => x.id !== c.id) }) },
  ]);
  const askDeleteAll = () => Alert.alert('Delete all activities?', 'This deletes all ' + st.classes.length + ' activities on every day. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete all', style: 'destructive', onPress: () => update({ classes: [] }) },
  ]);
  const actions = menu ? [
    { label: 'Edit', icon: 'create-outline', onPress: () => onEdit(menu) },
    ...(menu.repeat !== 'once' ? [{ label: 'Skip this date', icon: 'play-skip-forward-outline', onPress: () =>
      update({ classes: st.classes.map((x) => (x.id === menu.id ? { ...x, skip: [...(x.skip || []), date] } : x)) }) }] : []),
    { label: menu.repeat !== 'once' ? 'Delete all repeats' : 'Delete', icon: 'trash-outline', danger: true, onPress: () => askDelete(menu) },
    { label: 'Delete all activities', icon: 'trash-bin-outline', danger: true, onPress: askDeleteAll },
  ] : [];

  return (
    <View style={s.root}>
      <View style={[s.head, { backgroundColor: T.g }]}>
        <View style={s.bar}>
          <Pressable hitSlop={10} onPress={() => update({ hideStrip: !st.hideStrip })}>
            <Ionicons name={st.hideStrip ? 'calendar-outline' : 'chevron-up'} size={24} color="#fff" />
          </Pressable>
          {edit ? (
            <TextInput autoFocus style={s.title} value={st.title} maxLength={30}
              onChangeText={(t) => update({ title: t })} onBlur={() => setEdit(false)} onSubmitEditing={() => setEdit(false)} />
          ) : (
            <Pressable onPress={() => setEdit(true)}><Text style={s.title}>{st.title}</Text></Pressable>
          )}
          <Pressable hitSlop={10} onPress={onAdd}><Ionicons name="add" size={30} color="#fff" /></Pressable>
        </View>
        <Pressable hitSlop={8} onPress={() => setCal(true)}><Text style={s.sub}>{parse(date).toDateString() + ' \u25BE'}</Text></Pressable>
        {!!status && <Text style={s.live}>{status}</Text>}
        {st.hideStrip ? null : (
          <View style={s.strip}>
            <Pressable hitSlop={8} onPress={() => setDate(addDays(date, -7))}><Ionicons name="chevron-back" size={20} color="#fff" /></Pressable>
            {weekOf(date).map((d) => (
              <Pressable key={d} style={s.day} onPress={() => setDate(d)}>
                <Text style={s.dl}>{DAYS[parse(d).getDay()]}</Text>
                <View style={[s.dot, d === date && s.sel]}>
                  <Text style={[s.dn, d === date && { color: T.g }, d === today && d !== date && { fontWeight: '700' }]}>{parse(d).getDate()}</Text>
                </View>
                <Text style={s.mo}>{MON[parse(d).getMonth()]}</Text>
              </Pressable>
            ))}
            <Pressable hitSlop={8} onPress={() => setDate(addDays(date, 7))}><Ionicons name="chevron-forward" size={20} color="#fff" /></Pressable>
          </View>
        )}
      </View>
      <ScrollView contentContainerStyle={{ padding: 12 }}>
        {list.length === 0 && <Text style={s.empty}>Nothing planned for this day. Tap + to add an activity.</Text>}
        {list.map((c) => (
          <View key={c.id} style={[s.card, live && live.id === c.id && s.liveCard]}>
            <View style={s.time}><Text style={s.t1}>{fmt12(c.start)}</Text><Text style={s.t2}>{c.noEnd ? '' : fmt12(c.end)}</Text></View>
            <View style={[s.stripe, { backgroundColor: c.color }]} />
            <View style={{ flex: 1, padding: 10 }}>
              <Text style={s.subj}>{c.subject}</Text>
              <Text style={s.type}>{c.type}</Text>
              <StepList steps={c.steps} done={stepsDone(st, c.id, date)} onToggle={(sid) => update({ ticks: toggleStep(st, c.id, date, sid) })} />
              <View style={s.meta}>
                {!!c.room && <Text style={s.mt}><Ionicons name="location-outline" size={13} /> {c.room}</Text>}
                {!!c.teacher && <Text style={s.mt}><Ionicons name="person-outline" size={13} /> {c.teacher}</Text>}
              </View>
            </View>
            {!!st.learnMode && (() => {
              const done = !!(((st.doneAct || {})[date] || {})[c.id]);
              const over = !done && (date < today || (date === today && mins(c.noEnd ? c.start : c.end) <= nm));
              return (
                <Pressable hitSlop={8} onPress={() => { const b = tickBlock(st, c.start, date, done); if (b) return toast(b); update(toggleItemDone(st, { kind: 'c', id: c.id }, date)); }} style={{ alignItems: 'center', justifyContent: 'center', paddingLeft: 8 }}>
                  <Ionicons name={done ? 'checkbox' : 'square-outline'} size={28} color={done ? T.g : over ? '#F0A030' : '#B5BDB9'} />
                  {over && <Text style={{ fontSize: 10, fontWeight: '700', color: '#F0A030' }}>Confirm</Text>}
                </Pressable>
              );
            })()}
            <Pressable hitSlop={10} style={s.dots} onPress={() => setMenu(c)}>
              <Ionicons name="ellipsis-vertical" size={22} color="#888" />
            </Pressable>
          </View>
        ))}
        {list.length > 0 && <Text style={s.hint}>Tap the dots to edit, skip or delete an activity</Text>}
      </ScrollView>
      <ActionSheet visible={!!menu} title={menu ? menu.subject : ''} actions={actions} onClose={() => setMenu(null)} />
      <CalendarModal visible={cal} value={date} onPick={(d) => { setDate(d); setCal(false); }} onClose={() => setCal(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#EEE' },
  head: { backgroundColor: G, paddingTop: 44, paddingBottom: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 12 },
  title: { color: '#fff', fontSize: 20, fontWeight: '600', minWidth: 120, textAlign: 'center' },
  sub: { color: 'rgba(255,255,255,0.92)', textAlign: 'center', fontSize: 14, marginBottom: 6 },
  live: { color: '#fff', textAlign: 'center', fontSize: 13, fontWeight: '600', marginBottom: 10 },
  mo: { color: 'rgba(255,255,255,0.72)', fontSize: 10, marginTop: 3 },
  liveCard: { backgroundColor: '#D7F5E6' },
  strip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 6 },
  day: { alignItems: 'center', width: 40 },
  dl: { color: 'rgba(255,255,255,0.72)', fontSize: 11, marginBottom: 6 },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  sel: { backgroundColor: '#fff' },
  dn: { color: '#fff', fontSize: 15 },
  card: { flexDirection: 'row', backgroundColor: '#fff', marginBottom: 8, minHeight: 84 },
  time: { width: 76, alignItems: 'center', justifyContent: 'center' },
  t1: { fontSize: 15, color: '#222' },
  t2: { fontSize: 14, color: '#999' },
  stripe: { width: 3 },
  dots: { paddingHorizontal: 12, justifyContent: 'center' },
  subj: { fontSize: 18, fontWeight: '600', color: '#222' },
  type: { fontSize: 13, color: '#777', marginTop: 2 },
  meta: { flexDirection: 'row', gap: 14, marginTop: 8 },
  mt: { fontSize: 12, color: '#888' },
  empty: { textAlign: 'center', color: '#888', marginTop: 60 },
  hint: { textAlign: 'center', color: '#AAA', fontSize: 12, marginTop: 8 },
});
