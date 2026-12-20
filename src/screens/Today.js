import { useEffect, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Header, G } from '../ui';
import { fmt12 } from '../timefmt';
import PlanCard from '../PlanCard';
import { ymd, parse, addDays, eventsOn, taskOn } from '../data';
import { T } from '../theme';

const sec = (t) => { const [h, m] = t.split(':').map(Number); return h * 3600 + m * 60; };
const dur = (s) => {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(x).padStart(2, '0')}s`;
  return `${x}s`;
};
const upcoming = (st, now) => {
  const today = ymd(now);
  for (let i = 0; i < 8; i++) {
    const day = addDays(today, i);
    const list = eventsOn(st, day).map((e) => {
      const d = parse(day);
      const [h, m] = e.start.split(':').map(Number);
      d.setHours(h, m, 0, 0);
      return { ...e, day, at: d.getTime() };
    }).filter((e) => e.at > now.getTime()).sort((a, b) => a.at - b.at);
    if (list.length) return list[0];
  }
  return null;
};
const nextTask = (st, now) => {
  const today = ymd(now);
  for (let i = 0; i < 31; i++) {
    const day = addDays(today, i);
    let best = null;
    for (const t of st.tasks || []) {
      if (!taskOn(t, day)) continue;
      const d = parse(day);
      const [h, m] = t.due.time.split(':').map(Number);
      d.setHours(h, m, 0, 0);
      if (d.getTime() <= now.getTime()) continue;
      if (!best || d.getTime() < best.at) best = { text: t.text, at: d.getTime(), day, time: t.due.time };
    }
    if (best) return best;
  }
  return null;
};
const Label = ({ t }) => <Text style={{ fontSize: 13, color: '#777', marginTop: 10, marginBottom: 8 }}>{t}</Text>;

export default function Today({ st, update }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);
  const today = ymd(now);
  const tomorrow = addDays(today, 1);
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const list = eventsOn(st, today);
  const current = list.filter((e) => e.kind === 'class' && sec(e.start) <= nowSec && nowSec < sec(e.end));
  const next = upcoming(st, now);
  const showTask = st.showNextTask !== false;
  const nextT = showTask ? nextTask(st, now) : null;
  const loose = showTask && !nextT ? (st.tasks || []).find((t) => !t.due && !t.done) : null;
  const dayLabel = !next ? '' : next.day === today ? '' : next.day === tomorrow ? 'Tomorrow, ' : parse(next.day).toDateString() + ', ';
  return (
    <View style={{ flex: 1, backgroundColor: '#EEE' }}>
      <Header title="Today" />
      <ScrollView contentContainerStyle={{ padding: 12 }}>
        {st.learnMode && <PlanCard st={st} update={update} />}
        {current.map((e, i) => {
          const pct = Math.min(100, Math.max(0, ((nowSec - sec(e.start)) / (sec(e.end) - sec(e.start))) * 100));
          return (
            <View key={i} style={{ backgroundColor: e.color || T.g, padding: 16, marginBottom: 10, borderRadius: 12 }}>
              <Text style={{ color: '#fff', fontSize: 12, opacity: 0.9 }}>NOW</Text>
              <Text style={{ color: '#fff', fontSize: 24, fontWeight: '700', marginTop: 2 }}>{e.title}</Text>
              <Text style={{ color: '#fff', marginTop: 4 }}>{fmt12(e.start)} - {fmt12(e.end)} · ends in {dur(sec(e.end) - nowSec)}</Text>
              <View style={{ height: 8, backgroundColor: 'rgba(255,255,255,0.35)', borderRadius: 4, marginTop: 12 }}>
                <View style={{ height: 8, width: `${pct}%`, backgroundColor: '#fff', borderRadius: 4 }} />
              </View>
            </View>
          );
        })}
        <View style={{ backgroundColor: '#fff', padding: 16, marginBottom: 10, borderRadius: 12 }}>
          <Text style={{ color: '#777', fontSize: 12 }}>NEXT</Text>
          {next ? (
            <>
              <Text style={{ fontSize: 22, fontWeight: '700', color: '#222', marginTop: 2 }}>{next.title}</Text>
              <Text style={{ fontSize: 32, fontWeight: '700', color: T.g, marginTop: 6 }}>in {dur((next.at - now.getTime()) / 1000)}</Text>
              <Text style={{ color: '#777', marginTop: 4 }}>{dayLabel}{fmt12(next.start)}{next.kind === 'class' ? (next.end !== next.start ? ` - ${fmt12(next.end)}` : '') : ' · task'}</Text>
            </>
          ) : (
            <Text style={{ fontSize: 16, color: '#555', marginTop: 6 }}>Nothing coming up. Add an activity in Timetable.</Text>
          )}
        </View>
        {showTask && (
          <View style={{ backgroundColor: '#fff', padding: 16, marginBottom: 10, borderRadius: 12 }}>
            <Text style={{ color: '#777', fontSize: 12 }}>NEXT TASK</Text>
            {nextT ? (
              <>
                <Text style={{ fontSize: 20, fontWeight: '700', color: '#222', marginTop: 2 }}>{nextT.text}</Text>
                <Text style={{ fontSize: 26, fontWeight: '700', color: T.g, marginTop: 6 }}>in {dur((nextT.at - now.getTime()) / 1000)}</Text>
                <Text style={{ color: '#777', marginTop: 4 }}>{nextT.day === today ? '' : nextT.day === tomorrow ? 'Tomorrow, ' : parse(nextT.day).toDateString() + ', '}{fmt12(nextT.time)}</Text>
              </>
            ) : loose ? (
              <>
                <Text style={{ fontSize: 20, fontWeight: '700', color: '#222', marginTop: 2 }}>{loose.text}</Text>
                <Text style={{ color: '#777', marginTop: 4 }}>No time set</Text>
              </>
            ) : (
              <Text style={{ fontSize: 16, color: '#555', marginTop: 6 }}>No upcoming tasks.</Text>
            )}
          </View>
        )}
        <Label t="TODAY'S PLAN" />
        {list.length === 0 && <Text style={{ color: '#888', textAlign: 'center', marginTop: 10 }}>Nothing planned for today.</Text>}
        {list.map((e, i) => {
          const past = sec(e.kind === 'class' ? e.end : e.start) <= nowSec;
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8, opacity: past ? 0.5 : 1 }}>
              <View style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: e.color || '#9C6ADE' }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{e.title}</Text>
                <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{fmt12(e.start)}{e.kind === 'class' ? (e.end !== e.start ? ` - ${fmt12(e.end)}` : '') : ' · task'}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
