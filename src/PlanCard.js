import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dayProgress, streakOf, toggleItemDone, ymd } from './data';
import { fmt12 } from './timefmt';
import ResultsModal from './Results';
import { T } from './theme';

const G = '#00C16E';
const mm = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const msg = (done, total) => {
  if (total === 0) return 'Add an activity or a task with a time to start your plan.';
  if (done === total) return 'Day complete. Be proud of this one.';
  if (done === 0) return 'Start with your first item. Tick each box when you finish it.';
  if (done / total >= 0.6) return 'Almost there. Only ' + (total - done) + ' left to finish your plan.';
  return 'Good start. Keep going, one item at a time.';
};

export default function PlanCard({ st, update }) {
  const [res, setRes] = useState(false);
  const today = ymd(new Date());
  const now = new Date();
  const nowM = now.getHours() * 60 + now.getMinutes();
  const pr = dayProgress(st, today);
  const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0;
  const streak = streakOf(st, today);
  return (
    <>
      <View style={{ backgroundColor: T.g, borderRadius: 20, padding: 18, marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>TODAY'S PLAN</Text>
          {streak > 0 && (
            <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.22)' }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{streak + '-day streak'}</Text>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 6 }}>
          <Text style={{ color: '#fff', fontSize: 44, fontWeight: '800' }}>{pct + '%'}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 15, marginBottom: 10 }}>{pr.done + ' of ' + pr.total + ' done'}</Text>
        </View>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: 4 }}>
          <View style={{ width: pct + '%', height: 10, borderRadius: 5, backgroundColor: '#fff' }} />
        </View>
        <Text style={{ color: '#fff', fontSize: 14, marginTop: 12 }}>{msg(pr.done, pr.total)}</Text>
        <Pressable onPress={() => setRes(true)} style={{ marginTop: 14, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.22)' }}>
          <Ionicons name="stats-chart" size={16} color="#fff" />
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>See results</Text>
        </Pressable>
      </View>
      {pr.total > 0 && (
        <View style={{ backgroundColor: '#fff', borderRadius: 16, marginBottom: 12, overflow: 'hidden' }}>
          <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#7A8580', padding: 14, paddingBottom: 6 }}>FOLLOW YOUR PLAN</Text>
          {pr.items.map((it) => {
            const over = !it.done && mm(it.end) <= nowM;
            return (
              <View key={it.kind + it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 8, paddingVertical: 10 }}>
                <View style={{ width: 6, height: 34, borderRadius: 3, backgroundColor: it.color || T.g }} />
                <View style={{ flex: 1 }}>
                  <Text style={[{ fontSize: 16, fontWeight: '600', color: '#1C2421' }, it.done && { color: '#9AA39F', textDecorationLine: 'line-through' }]}>{it.title}</Text>
                  <Text style={{ fontSize: 13, color: over ? '#F0A030' : '#7A8580', marginTop: 2, fontWeight: over ? '700' : '400' }}>
                    {over ? 'Time is up. Tick the box to confirm' : fmt12(it.start) + (it.end !== it.start ? ' - ' + fmt12(it.end) : '') + (it.kind === 't' ? ' \u00B7 task' : '') + (it.steps ? ' \u00B7 ' + it.stepsDone + '/' + it.steps + ' steps' : '')}
                  </Text>
                </View>
                <Pressable hitSlop={8} onPress={() => update(toggleItemDone(st, it, today))} style={{ padding: 6 }}>
                  <Ionicons name={it.done ? 'checkbox' : 'square-outline'} size={30} color={it.done ? T.g : over ? '#F0A030' : '#B5BDB9'} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
      <ResultsModal st={st} visible={res} onClose={() => setRes(false)} />
    </>
  );
}
