import { useEffect } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { addDays, dayProgress, parse, ymd } from './data';
import { fmt12 } from './timefmt';
import { askUpgrade, Crown } from './plus';
import { T } from './theme';

const G = '#00C16E';
const OUTSTANDING = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const grade = (p) => (p >= 90 ? ['Outstanding', OUTSTANDING] : p >= 75 ? ['Great', '#22A06B'] : p >= 60 ? ['Good', '#3B82F6'] : p >= 40 ? ['Keep building', '#F0A030'] : ['Fresh start', '#E5617A']);
const note = (p, total) => {
  if (!total) return 'No plan for today yet. Add activities or tasks with a time.';
  if (p === 100) return 'Perfect day! Every planned item is done.';
  if (p >= 75) return 'Great work. You followed most of your plan.';
  if (p >= 60) return 'Good effort. One more push tomorrow.';
  if (p >= 40) return 'A fair start. Try fewer items and finish them.';
  return 'Every day is a fresh start. Plan fewer things and tick them off.';
};
const scoreOf = (st, date) => {
  const pr = dayProgress(st, date);
  return { ...pr, pct: pr.total ? Math.round((pr.done / pr.total) * 100) : 0 };
};

export function Cheer({ st, update, ready }) {
  const today = ymd(new Date());
  const pr = dayProgress(st, today);
  useEffect(() => {
    if (!ready || !st.learnMode) return;
    if (pr.total >= 2 && pr.done < pr.total && pr.done / pr.total >= 0.6 && !(st.cheer || {})[today]) {
      update({ cheer: { ...(st.cheer || {}), [today]: true } });
      const left = pr.items.filter((x) => !x.done).slice(0, 2).map((x) => x.title).join(' and ');
      Notifications.scheduleNotificationAsync({
        content: { title: 'Great progress! \uD83D\uDCAA', body: pr.done + ' of ' + pr.total + ' done. Finish ' + left + ' to complete your day.', sound: 'default' },
        trigger: { channelId: 'ended' },
      }).catch(() => {});
    }
  }, [ready, st.learnMode, pr.done, pr.total]);
  return null;
}

export default function ResultsModal({ st, visible, onClose }) {
  const today = ymd(new Date());
  const r = scoreOf(st, today);
  const [label, color] = grade(r.pct);
  const steps = r.items.reduce((a, x) => a + x.steps, 0);
  const stepsDone = r.items.reduce((a, x) => a + x.stepsDone, 0);
  const span = st.plus ? 30 : 7;
  const week = Array.from({ length: span }, (_, i) => { const d = addDays(today, i - (span - 1)); return { d, ...scoreOf(st, d) }; });
  const used = week.filter((w) => w.total > 0);
  const avg = used.length ? Math.round(used.reduce((a, w) => a + w.pct, 0) / used.length) : 0;
  const card = { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginTop: 12 };
  const head = { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED, marginBottom: 10 };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F2F4F3' }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 48, paddingBottom: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 26, fontWeight: '800', color: INK }}>Your results</Text>
            <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close-circle" size={32} color="#B5BDB9" /></Pressable>
          </View>
          <Text style={{ fontSize: 14, color: MUTED, marginTop: 2 }}>{parse(today).toDateString()}</Text>

          <View style={{ ...card, alignItems: 'center', paddingVertical: 24 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED }}>YOUR MARK</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 4 }}>
              <Text style={{ fontSize: 72, fontWeight: '800', color }}>{r.pct}</Text>
              <Text style={{ fontSize: 24, fontWeight: '700', color: MUTED, marginBottom: 12 }}>/100</Text>
            </View>
            <View style={{ paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, backgroundColor: color + '22' }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color }}>{label}</Text>
            </View>
            <Text style={{ fontSize: 15, color: INK, textAlign: 'center', marginTop: 14, lineHeight: 22 }}>{note(r.pct, r.total)}</Text>
            <Text style={{ fontSize: 12, color: MUTED, textAlign: 'center', marginTop: 8 }}>
              {r.done + ' of ' + r.total + ' items confirmed. Mark = items done divided by items planned.'}
            </Text>
          </View>

          {r.total > 0 && (
            <View style={card}>
              <Text style={head}>TODAY'S ITEMS</Text>
              {r.items.map((it) => (
                <View key={it.kind + it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
                  <Ionicons name={it.done ? 'checkmark-circle' : 'close-circle'} size={24} color={it.done ? T.g : '#C9D0CC'} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: it.done ? INK : MUTED }}>{it.title}</Text>
                    <Text style={{ fontSize: 12, color: MUTED }}>{fmt12(it.start) + (it.end !== it.start ? ' - ' + fmt12(it.end) : '')}</Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: it.done ? T.g : '#B5BDB9' }}>{it.done ? 'Done' : 'Not done'}</Text>
                </View>
              ))}
              {steps > 0 && <Text style={{ fontSize: 13, color: MUTED, marginTop: 8 }}>{'Steps completed: ' + stepsDone + ' of ' + steps}</Text>}
            </View>
          )}

          <View style={card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ ...head, marginBottom: 0 }}>{'LAST ' + span + ' DAYS'}</Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: INK }}>{used.length ? 'Average ' + avg + '/100' : 'No plans yet'}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 100, marginTop: 8 }}>
              {week.map((w) => (
                <View key={w.d} style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={{ fontSize: 10, color: MUTED, marginBottom: 4 }}>{w.total && span === 7 ? w.pct : ''}</Text>
                  <View style={{ width: span === 7 ? 22 : 6, borderRadius: span === 7 ? 6 : 3, height: Math.max(4, Math.round(w.pct * 0.6)), backgroundColor: !w.total ? '#E3E8E5' : w.pct >= 75 ? T.g : w.pct >= 40 ? '#F0A030' : '#E5617A' }} />
                  <Text style={{ fontSize: 11, marginTop: 6, fontWeight: w.d === today ? '800' : '500', color: w.d === today ? INK : MUTED }}>{span === 7 ? DOW[parse(w.d).getDay()] : (parse(w.d).getDate() % 5 === 0 ? String(parse(w.d).getDate()) : '')}</Text>
                </View>
              ))}
            </View>
          </View>

          {!st.plus && (
            <Pressable onPress={() => { onClose(); setTimeout(() => askUpgrade('feature', '30-day results history'), 350); }} style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Crown size={22} />
              <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: INK }}>See your last 30 days</Text>
              <Ionicons name="chevron-forward" size={20} color="#B5BDB9" />
            </Pressable>
          )}
          <Pressable onPress={onClose} style={{ marginTop: 18, padding: 15, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Close</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}
