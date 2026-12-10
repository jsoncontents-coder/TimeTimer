import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, Share, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, G } from '../ui';
import { ymd, findClash, favorites } from '../data';
import { fmt12 } from '../timefmt';
import { HelpCards } from './Help';
import Lessons from '../Lessons';
import PrivacyRow from '../Privacy';
import AccountRows from '../AccountRows';

const KEYS = ['title', 'hideStrip', 'classes', 'tasks', 'lead', 'remind', 'snooze', 'alarmMode', 'timeMode', 'notifyEnd', 'showNextTask', 'classStyle', 'taskStyle', 'widgetTheme', 'widgetContent', 'habits', 'ticks', 'learnMode', 'doneAct', 'plan', 'lessons', 'learnIntro', 'cheer'];
const COL = { Work: '#5B7CFA', Meal: '#F0A030', Exercise: G, Personal: '#9C6ADE', Rest: '#3BA6C9', Family: '#E5617A', Errand: '#E5617A' };
const TEMPLATES = [
  ['Workday', 'Morning, work, lunch, exercise, evening', [
    ['Morning routine', 'Personal', '06:00', '07:00', 'weekdays'], ['Work', 'Work', '08:00', '12:00', 'weekdays'],
    ['Lunch', 'Meal', '12:00', '13:00', 'weekdays'], ['Work', 'Work', '13:00', '17:00', 'weekdays'],
    ['Exercise', 'Exercise', '18:00', '19:00', 'weekdays'], ['Dinner', 'Meal', '19:30', '20:30', 'daily'], ['Wind down', 'Rest', '21:30', '22:30', 'daily']]],
  ['Healthy day', 'Water, meals, walk, sleep', [
    ['Wake up and water', 'Personal', '06:30', '06:45', 'daily'], ['Breakfast', 'Meal', '07:00', '07:30', 'daily'],
    ['Walk', 'Exercise', '17:30', '18:15', 'daily'], ['Dinner', 'Meal', '19:00', '19:45', 'daily'], ['Sleep', 'Rest', '22:00', '23:00', 'daily']]],
  ['Small business', 'Open, restock, accounts, close', [
    ['Open shop', 'Work', '07:30', '08:00', 'weekdays'], ['Serve customers', 'Work', '08:00', '12:00', 'weekdays'],
    ['Lunch', 'Meal', '12:00', '13:00', 'weekdays'], ['Restock', 'Errand', '13:00', '15:00', 'weekdays'],
    ['Accounts', 'Work', '17:00', '17:45', 'weekdays'], ['Close shop', 'Work', '18:00', '18:30', 'weekdays']]],
  ['Fitness', 'Workout, stretch, recovery', [
    ['Stretch', 'Exercise', '06:00', '06:15', 'daily'], ['Workout', 'Exercise', '06:15', '07:15', 'daily'],
    ['Protein meal', 'Meal', '07:30', '08:00', 'daily'], ['Evening walk', 'Exercise', '18:30', '19:00', 'daily']]],
];

const Label = ({ t }) => <Text style={{ fontSize: 13, color: '#777', marginTop: 10, marginBottom: 8 }}>{t}</Text>;
const Row = ({ icon, title, sub, onPress }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
    <Ionicons name={icon} size={24} color={G} />
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{title}</Text>
      <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{sub}</Text>
    </View>
    <Ionicons name="chevron-forward" size={22} color="#999" />
  </Pressable>
);

export default function More({ st, update, goTime }) {
  const [restoring, setRestoring] = useState(false);
  const [raw, setRaw] = useState('');
  const [err, setErr] = useState('');

  const addAll = (items) => {
    const day = ymd(new Date());
    const list = [...st.classes];
    const skipped = [];
    items.forEach(([subject, type, start, end, repeat], i) => {
      const c = { id: String(Date.now() + i), subject, type, room: '', teacher: '', start, end, repeat, color: COL[type] || G, date: day, skip: [] };
      if (findClash({ classes: list, tasks: st.tasks }, c)) skipped.push(subject);
      else list.push(c);
    });
    update({ classes: list });
    goTime();
    if (skipped.length) Alert.alert('Some activities were skipped', `Added ${list.length - st.classes.length}. The time has been taken for: ${skipped.join(', ')}.`);
  };
  const apply = ([name, , items]) => Alert.alert(name, `Add ${items.length} activities starting today?`, [
    { text: 'Add', onPress: () => addAll(items) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  const favC = favorites(st, 'c');
  const favT = favorites(st, 't');
  const hide = (kind, f) => {
    const h = st.habits || {};
    update({ habits: { ...h, [kind]: { ...(h[kind] || {}), [f.key]: { n: f.n, v: f.v, hidden: true } } } });
  };
  const addFavC = (f) => {
    const v = f.v;
    const c = { id: String(Date.now()), subject: v.subject, type: v.type, room: v.room, teacher: v.teacher, start: v.start, end: v.end, noEnd: v.noEnd, repeat: v.repeat, color: v.color, style: 'default', date: ymd(new Date()), skip: [] };
    const k = findClash(st, c);
    if (k) return Alert.alert('Time is taken', 'The time has been taken by "' + k.title + '". Free that slot first, or add the activity from the Timetable tab with another time.');
    update({ classes: [...st.classes, c] });
    goTime();
  };
  const addFavT = (f) => {
    const v = f.v;
    let due = null;
    if (v.time) {
      const now = new Date();
      const [h, m] = v.time.split(':').map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      due = { date: ymd(d.getTime() > now.getTime() ? now : new Date(now.getTime() + 86400000)), time: v.time };
    }
    const until = due && v.until && v.until > due.time ? v.until : null;
    if (due) {
      const k = findClash(st, { date: due.date, start: due.time, end: until || due.time, repeat: v.repeat });
      if (k) return Alert.alert('Time is taken', 'The time has been taken by "' + k.title + '".');
    }
    update({ tasks: [...st.tasks, { id: String(Date.now()), text: v.text, done: false, doneDays: [], due, until, style: 'default', repeat: due ? v.repeat : 'once' }] });
    Alert.alert('Task added', v.text);
  };

  const backup = () => {
    const data = {};
    KEYS.forEach((k) => { if (k in st) data[k] = st[k]; });
    Share.share({ title: 'TimeTimer backup', message: JSON.stringify({ app: 'TimeTimer', v: 1, data }) }).catch(() => {});
  };
  const restore = () => {
    try {
      const t = raw.trim();
      const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
      const d = j.data;
      if (j.app !== 'TimeTimer' || !d || !Array.isArray(d.classes) || !Array.isArray(d.tasks)) throw new Error('bad');
      Alert.alert('Restore backup?', `This replaces your current data with ${d.classes.length} activities and ${d.tasks.length} tasks.`, [
        { text: 'Restore', style: 'destructive', onPress: () => {
          const p = {};
          KEYS.forEach((k) => { if (k in d) p[k] = d[k]; });
          update(p);
          setRestoring(false); setRaw(''); setErr('');
          goTime();
        } },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } catch {
      setErr('That is not a valid TimeTimer backup. Copy the whole backup text and paste it here.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#EEE' }}>
      <Header title="More" />
      <ScrollView contentContainerStyle={{ padding: 12 }}>
        <Label t="BACKUP" />
        <Row icon="cloud-upload-outline" title="Back up my data" sub="Share it to WhatsApp, Gmail or Notes" onPress={backup} />
        <Row icon="cloud-download-outline" title="Restore from backup" sub="Paste a backup you saved" onPress={() => { setErr(''); setRestoring(true); }} />
        <Label t="TEMPLATES" />
        {(favC.length > 0 || favT.length > 0) && (
          <>
            <Text style={{ fontSize: 13, color: G, fontWeight: '600', marginBottom: 8 }}>LEARNED FROM YOU</Text>
            {favC.map((f) => (
              <Pressable key={'c' + f.key} onPress={() => addFavC(f)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
                <View style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: f.v.color || G }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{f.v.subject}</Text>
                  <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{fmt12(f.v.start)}{f.v.noEnd ? '' : ' - ' + fmt12(f.v.end)} · used {f.n} times</Text>
                </View>
                <Pressable hitSlop={10} onPress={() => hide('c', f)}><Ionicons name="close-circle-outline" size={22} color="#999" /></Pressable>
                <Ionicons name="add-circle-outline" size={24} color="#999" />
              </Pressable>
            ))}
            {favT.map((f) => (
              <Pressable key={'t' + f.key} onPress={() => addFavT(f)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
                <Ionicons name="checkbox-outline" size={24} color={G} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{f.v.text}</Text>
                  <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>Task{f.v.time ? ' · ' + fmt12(f.v.time) : ''} · used {f.n} times</Text>
                </View>
                <Pressable hitSlop={10} onPress={() => hide('t', f)}><Ionicons name="close-circle-outline" size={22} color="#999" /></Pressable>
                <Ionicons name="add-circle-outline" size={24} color="#999" />
              </Pressable>
            ))}
            <Text style={{ fontSize: 13, color: '#777', marginBottom: 8 }}>STARTER TEMPLATES</Text>
          </>
        )}
        {TEMPLATES.map((t) => (
          <Pressable key={t[0]} onPress={() => apply(t)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
            <Ionicons name="albums-outline" size={24} color={G} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{t[0]}</Text>
              <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{t[1]}</Text>
            </View>
            <Ionicons name="add-circle-outline" size={24} color="#999" />
          </Pressable>
        ))}
        <AccountRows st={st} update={update} goTime={goTime} />
        <Lessons st={st} update={update} />
        <Label t="HELP" />
        <HelpCards />
        <PrivacyRow />
        <Text style={{ textAlign: 'center', color: '#AAA', fontSize: 12, marginTop: 16 }}>TimeTimer</Text>
      </ScrollView>
      <Modal visible={restoring} animationType="slide" onRequestClose={() => setRestoring(false)}>
        <View style={{ flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 50 }}>
          <Text style={{ fontSize: 22, fontWeight: '600', marginBottom: 8 }}>Restore backup</Text>
          <Text style={{ color: '#777', marginBottom: 12 }}>Paste the full backup text you saved.</Text>
          <TextInput multiline value={raw} onChangeText={(v) => { setRaw(v); setErr(''); }} placeholder="Paste backup here" placeholderTextColor="#999"
            style={{ flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, textAlignVertical: 'top', color: '#222' }} />
          {!!err && <Text style={{ color: '#D33', marginTop: 10 }}>{err}</Text>}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Pressable onPress={() => setRestoring(false)} style={{ flex: 1, alignItems: 'center', padding: 14, borderRadius: 12, backgroundColor: '#E5E5E5' }}><Text>Cancel</Text></Pressable>
            <Pressable onPress={restore} style={{ flex: 1, alignItems: 'center', padding: 14, borderRadius: 12, backgroundColor: G }}><Text style={{ color: '#fff', fontWeight: '600' }}>Restore</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
