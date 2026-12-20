import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { G } from '../ui';
import { ymd, findClash, favorites } from '../data';
import { fmt12 } from '../timefmt';
import { askUpgrade, atLimit, FREE_LIMIT } from '../plus';
import { T } from '../theme';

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

const Label = ({ t, color }) => <Text style={{ fontSize: 13, color: color || '#777', fontWeight: color ? '600' : '400', marginTop: 10, marginBottom: 8 }}>{t}</Text>;
const card = { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 };

function build(r, today) {
  const v = r.v;
  const id = String(Date.now() + Math.floor(Math.random() * 100000));
  const steps = (v.steps || []).map((s, j) => ({ id: id + '-' + j, text: s.text }));
  if (r.kind === 'c') {
    const repeat = v.repeat || 'once';
    return { id, subject: v.subject, type: v.type || '', room: v.room || '', teacher: v.teacher || '', start: v.start, end: v.end, noEnd: !!v.noEnd, repeat, color: v.color || T.g, style: 'default', skip: [], steps, date: repeat === 'once' && v.date < today ? today : v.date };
  }
  const repeat = v.repeat || 'once';
  let due = v.due || null;
  if (due && repeat === 'once' && due.date < today) due = null;
  const until = due && v.until && v.until > due.time ? v.until : null;
  return { id, text: v.text, done: false, doneDays: [], due, until, style: 'default', steps, repeat: due ? repeat : 'once' };
}

export default function Templates({ visible, onClose, st, update, goTime }) {
  const received = st.received || [];
  const favC = favorites(st, 'c');
  const favT = favorites(st, 't');

  const hide = (kind, f) => {
    const h = st.habits || {};
    update({ habits: { ...h, [kind]: { ...(h[kind] || {}), [f.key]: { n: f.n, v: f.v, hidden: true } } } });
  };

  const addAll = (items) => {
    const day = ymd(new Date());
    const list = [...st.classes];
    const skipped = [];
    let over = 0;
    items.forEach(([subject, type, start, end, repeat], i) => {
      const c = { id: String(Date.now() + i), subject, type, room: '', teacher: '', start, end, repeat, color: COL[type] || T.g, date: day, skip: [] };
      if (!st.plus && list.length >= FREE_LIMIT) over += 1;
      else if (findClash({ classes: list, tasks: st.tasks }, c)) skipped.push(subject);
      else list.push(c);
    });
    const added = list.length - st.classes.length;
    update({ classes: list });
    onClose();
    goTime();
    if (over) setTimeout(() => askUpgrade('limit', 'activities', 'Added ' + added + '. ' + over + ' more were not added.'), 400);
    else if (skipped.length) Alert.alert('Some activities were skipped', `Added ${added}. The time has been taken for: ${skipped.join(', ')}.`);
  };
  const apply = ([name, , items]) => Alert.alert(name, `Add ${items.length} activities starting today?`, [
    { text: 'Add', onPress: () => addAll(items) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  const addFavC = (f) => {
    if (atLimit(st, 'classes')) return askUpgrade('limit', 'activities');
    const v = f.v;
    const c = { id: String(Date.now()), subject: v.subject, type: v.type, room: v.room, teacher: v.teacher, start: v.start, end: v.end, noEnd: v.noEnd, repeat: v.repeat, color: v.color, style: 'default', date: ymd(new Date()), skip: [] };
    const k = findClash(st, c);
    if (k) return Alert.alert('Time is taken', 'The time has been taken by "' + k.title + '". Free that slot first, or add the activity from the Timetable tab with another time.');
    update({ classes: [...st.classes, c] });
    onClose();
    goTime();
  };
  const addFavT = (f) => {
    if (atLimit(st, 'tasks')) return askUpgrade('limit', 'tasks');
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

  const takeReceived = (rs) => {
    const today = ymd(new Date());
    const classes = [...st.classes];
    const tasks = [...st.tasks];
    const left = [];
    const clashed = [];
    let over = 0;
    let overKind = 'activities';
    rs.forEach((r) => {
      const item = build(r, today);
      if (r.kind === 'c') {
        if (!st.plus && classes.length >= FREE_LIMIT) { over += 1; overKind = 'activities'; left.push(r); return; }
        if (findClash({ classes, tasks }, item)) { clashed.push(item.subject); left.push(r); return; }
        classes.push(item);
      } else {
        if (!st.plus && tasks.length >= FREE_LIMIT) { over += 1; overKind = 'tasks'; left.push(r); return; }
        if (item.due && findClash({ classes, tasks }, { date: item.due.date, start: item.due.time, end: item.until || item.due.time, repeat: item.repeat })) { clashed.push(item.text); left.push(r); return; }
        tasks.push(item);
      }
    });
    const added = rs.length - left.length;
    update({ classes, tasks, received: received.filter((x) => !rs.some((r) => r.id === x.id)).concat(left) });
    if (over) setTimeout(() => askUpgrade('limit', overKind, 'Added ' + added + '. ' + over + ' not added.'), 400);
    else if (clashed.length) Alert.alert(added ? 'Added ' + added : 'Time is taken', 'The time is already taken for: ' + clashed.join(', ') + '. Those stay in Received.');
    else Alert.alert('Added to your plan', added + (added === 1 ? ' item' : ' items') + ' added.');
  };
  const dropReceived = (r) => update({ received: received.filter((x) => x.id !== r.id) });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#EEE' }}>
        <View style={{ backgroundColor: T.g, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable hitSlop={10} onPress={onClose}><Ionicons name="arrow-back" size={26} color="#fff" /></Pressable>
          <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 22, fontWeight: '600', marginRight: 26 }}>Templates</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
          {received.length > 0 && (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Label t="RECEIVED" color={T.g} />
                <Pressable hitSlop={8} onPress={() => takeReceived(received)}><Text style={{ color: T.g, fontWeight: '700', fontSize: 14 }}>Add all</Text></Pressable>
              </View>
              {received.map((r) => (
                <Pressable key={r.id} onPress={() => takeReceived([r])} style={card}>
                  {r.kind === 'c' ? <View style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: r.v.color || T.g }} /> : <Ionicons name="checkbox-outline" size={24} color={T.g} />}
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{r.kind === 'c' ? r.v.subject : r.v.text}</Text>
                    <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{(r.kind === 'c' ? 'Activity \u00B7 ' + fmt12(r.v.start) : 'Task' + (r.v.due ? ' \u00B7 ' + fmt12(r.v.due.time) : '')) + ' \u00B7 from ' + r.from}</Text>
                  </View>
                  <Pressable hitSlop={10} onPress={() => dropReceived(r)}><Ionicons name="close-circle-outline" size={22} color="#999" /></Pressable>
                  <Ionicons name="add-circle-outline" size={24} color="#999" />
                </Pressable>
              ))}
            </>
          )}
          {(favC.length > 0 || favT.length > 0) && (
            <>
              <Label t="LEARNED FROM YOU" color={T.g} />
              {favC.map((f) => (
                <Pressable key={'c' + f.key} onPress={() => addFavC(f)} style={card}>
                  <View style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: f.v.color || T.g }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{f.v.subject}</Text>
                    <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{fmt12(f.v.start)}{f.v.noEnd ? '' : ' - ' + fmt12(f.v.end)} · used {f.n} times</Text>
                  </View>
                  <Pressable hitSlop={10} onPress={() => hide('c', f)}><Ionicons name="close-circle-outline" size={22} color="#999" /></Pressable>
                  <Ionicons name="add-circle-outline" size={24} color="#999" />
                </Pressable>
              ))}
              {favT.map((f) => (
                <Pressable key={'t' + f.key} onPress={() => addFavT(f)} style={card}>
                  <Ionicons name="checkbox-outline" size={24} color={T.g} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{f.v.text}</Text>
                    <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>Task{f.v.time ? ' · ' + fmt12(f.v.time) : ''} · used {f.n} times</Text>
                  </View>
                  <Pressable hitSlop={10} onPress={() => hide('t', f)}><Ionicons name="close-circle-outline" size={22} color="#999" /></Pressable>
                  <Ionicons name="add-circle-outline" size={24} color="#999" />
                </Pressable>
              ))}
            </>
          )}
          <Label t="STARTER TEMPLATES" />
          {TEMPLATES.map((t) => (
            <Pressable key={t[0]} onPress={() => apply(t)} style={card}>
              <Ionicons name="albums-outline" size={24} color={T.g} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{t[0]}</Text>
                <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{t[1]}</Text>
              </View>
              <Ionicons name="add-circle-outline" size={24} color="#999" />
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}
