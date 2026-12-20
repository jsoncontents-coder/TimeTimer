import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { classesFor, taskOn, ymd, dayProgress, streakOf } from './data';
import ResultsModal, { Cheer } from './Results';
import { T } from './theme';

const G = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const pretty = (m) => (m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : ''));
const TIP = { warn: ['warning', '#F0A030', '#FFF3E0'], tip: ['bulb', '#3B82F6', '#E8F0FE'], good: ['checkmark-circle', G, '#E6F9F0'] };

export function coachTips(st, kind, item) {
  const tips = [];
  const add = (type, text) => tips.push({ type, text });
  if (kind === 'c') {
    const noEnd = item.noEnd || item.end === item.start;
    const dur = noEnd ? 0 : mins(item.end) - mins(item.start);
    if (noEnd) add('tip', 'Add an end time. A start and an end turn it into a plan you can actually check off.');
    else if (dur > 120) add('warn', 'This block is ' + pretty(dur) + ' long. Focus fades, so split it into 25 to 50 minute blocks with a short break between.');
    else if (dur >= 25 && dur <= 90) add('good', pretty(dur) + ' is a great length for focused work.');
    if (!(item.steps || []).length && (noEnd || dur >= 30)) add('tip', 'Add 2 or 3 steps so you know exactly what to do when it starts.');
    else if ((item.steps || []).length) add('good', 'Steps added. You will know exactly what to do.');
    const day = classesFor(st, item.date).filter((c) => c.id !== item.id);
    const near = day.find((c) => c.end === item.start || c.start === item.end);
    if (near) add('tip', 'It sits right next to "' + near.subject + '". Leave 5 to 10 minutes between activities to reset.');
    const h = mins(item.start);
    const rest = /sleep|rest|bed|nap/i.test(item.subject + ' ' + (item.type || ''));
    if (!rest && (h >= 23 * 60 || h < 5 * 60)) add('warn', 'Very late or very early. Protect your sleep, because tired days run slower.');
    if (day.length + 1 >= 8) add('warn', 'Your day now has ' + (day.length + 1) + ' activities. Plan fewer things and finish them.');
  } else {
    if (!item.due) add('tip', 'Give it a time. Tasks with a time are much more likely to get done.');
    else add('good', 'It has a time, so it has a place in your day.');
    if (!(item.steps || []).length) add('tip', 'Break it into small steps. Starting is easier when the first step is tiny.');
    else add('good', 'Steps added. One small step at a time.');
    if (item.due) {
      let n = 0;
      for (const t of st.tasks || []) if (t.id !== item.id && taskOn(t, item.due.date)) n += 1;
      if (n + 1 >= 5) add('warn', 'That is ' + (n + 1) + ' tasks on one day. Pick your top 3 first.');
    }
  }
  const rank = { warn: 0, tip: 1, good: 2 };
  tips.sort((a, b) => rank[a.type] - rank[b.type]);
  const fix = tips.filter((t) => t.type !== 'good').slice(0, 2);
  const good = tips.filter((t) => t.type === 'good').slice(0, fix.length ? 1 : 2);
  const out = [...fix, ...good];
  if (!out.length) out.push({ type: 'good', text: 'Nice plan. Now follow it and tick it off on the Today tab.' });
  return out;
}

function Confetti() {
  const { width, height } = Dimensions.get('window');
  const items = useRef(Array.from({ length: 16 }, (_, i) => ({
    v: new Animated.Value(0),
    x: Math.random() * (width - 40),
    e: ['\uD83C\uDF89', '\u2728', '\uD83C\uDFC6', '\u2B50'][i % 4],
    d: 2400 + Math.random() * 1800,
    s: 22 + Math.random() * 18,
  }))).current;
  useEffect(() => {
    items.forEach((it, i) => Animated.loop(Animated.timing(it.v, { toValue: 1, duration: it.d, delay: i * 140, easing: Easing.linear, useNativeDriver: true })).start());
  }, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {items.map((it, i) => (
        <Animated.Text key={i} style={{ position: 'absolute', left: it.x, top: -40, fontSize: it.s, opacity: 0.92, transform: [{ translateY: it.v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 80] }) }] }}>{it.e}</Animated.Text>
      ))}
    </View>
  );
}

const sheet = { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 28 };
const overlay = { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' };
const bigBtn = { marginTop: 14, padding: 15, borderRadius: 14, backgroundColor: G, alignItems: 'center' };

export default function CoachHost({ st, update, ready }) {
  const [coach, setCoach] = useState(null);
  const [intro, setIntro] = useState(false);
  const [party, setParty] = useState(null);
  const [showRes, setShowRes] = useState(false);
  const prev = useRef(null);
  const today = ymd(new Date());
  const pr = dayProgress(st, today);
  const nTasks = (st.tasks || []).length;

  useEffect(() => {
    if (!ready) return;
    const cur = { c: st.classes.length, t: nTasks };
    const p = prev.current;
    prev.current = cur;
    if (!p || !st.learnMode) return;
    if (cur.c === p.c + 1) {
      const item = st.classes[st.classes.length - 1];
      setCoach({ kind: 'c', item, tips: coachTips(st, 'c', item) });
    } else if (cur.t === p.t + 1) {
      const item = st.tasks[st.tasks.length - 1];
      setCoach({ kind: 't', item, tips: coachTips(st, 't', item) });
    }
  }, [ready, st.classes.length, nTasks]);

  useEffect(() => {
    if (ready && st.learnMode && !st.learnIntro) setIntro(true);
  }, [ready, st.learnMode]);

  useEffect(() => {
    if (!ready || !st.learnMode) return;
    if (pr.total > 0 && pr.done === pr.total && (st.plan || {})[today] !== 'done') {
      const plan = { ...(st.plan || {}), [today]: 'done' };
      update({ plan });
      setParty({ total: pr.total, streak: streakOf({ ...st, plan }, today) });
      Notifications.scheduleNotificationAsync({
        content: { title: 'Plan complete! \uD83C\uDF89', body: 'You finished all ' + pr.total + ' items today. That is how great days are built.', sound: 'default' },
        trigger: { channelId: 'ended' },
      }).catch(() => {});
    }
  }, [ready, st.learnMode, pr.done, pr.total]);

  return (
    <>
      <Modal visible={!!coach} transparent animationType="slide" onRequestClose={() => setCoach(null)}>
        <Pressable style={overlay} onPress={() => setCoach(null)}>
          <Pressable onPress={() => {}} style={sheet}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: T.light, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="school" size={24} color={T.g} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: T.g }}>COACH</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: INK }}>{coach && coach.kind === 'c' ? 'Nice plan! Make it work' : 'Task added. Set it up to win'}</Text>
              </View>
            </View>
            {coach && coach.tips.map((t, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12, backgroundColor: TIP[t.type][2], borderRadius: 14, padding: 12, marginBottom: 8 }}>
                <Ionicons name={TIP[t.type][0]} size={22} color={TIP[t.type][1]} />
                <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, color: INK }}>{t.text}</Text>
              </View>
            ))}
            <Text style={{ fontSize: 13, color: MUTED, marginTop: 4 }}>Now follow it: tick it off on the Today tab when you finish.</Text>
            <Pressable onPress={() => setCoach(null)} style={bigBtn}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Got it</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Cheer st={st} update={update} ready={ready} />
      <ResultsModal st={st} visible={showRes} onClose={() => setShowRes(false)} />
      <Modal visible={intro} transparent animationType="slide" onRequestClose={() => setIntro(false)}>
        <View style={overlay}>
          <View style={sheet}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: INK }}>Welcome to Learning mode</Text>
            <Text style={{ fontSize: 14, color: MUTED, marginTop: 4, marginBottom: 14 }}>Plan better, follow through, and build a habit.</Text>
            {[['create-outline', 'Plan it', 'Add activities and tasks. The coach checks each one and shares quick tips.'], ['checkmark-circle-outline', 'Follow it', 'Open the Today tab and tick items off as you finish them. There are no start reminders: you remind the app.'], ['trophy-outline', 'Celebrate', 'Finish your whole plan for a celebration. If you are close, you will get a nudge.']].map(([icon, t, d]) => (
              <View key={t} style={{ flexDirection: 'row', gap: 14, marginBottom: 14 }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: T.light, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={icon} size={24} color={T.g} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: INK }}>{t}</Text>
                  <Text style={{ fontSize: 14, color: MUTED, marginTop: 2 }}>{d}</Text>
                </View>
              </View>
            ))}
            <Pressable onPress={() => { update({ learnIntro: true }); setIntro(false); }} style={bigBtn}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Start learning</Text></Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={!!party} animationType="fade" onRequestClose={() => setParty(null)}>
        <View style={{ flex: 1, backgroundColor: T.g, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <Confetti />
          <Text style={{ fontSize: 88 }}>{'\uD83C\uDFC6'}</Text>
          <Text style={{ fontSize: 32, fontWeight: '800', color: '#fff', textAlign: 'center', marginTop: 12 }}>Plan complete!</Text>
          <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.92)', textAlign: 'center', marginTop: 8, lineHeight: 23 }}>
            {'You finished all ' + (party ? party.total : 0) + ' items today. That is discipline, and it adds up.'}
          </Text>
          {party && party.streak > 1 && (
            <View style={{ marginTop: 18, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.22)' }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{'\uD83D\uDD25 ' + party.streak + '-day streak'}</Text>
            </View>
          )}
          <Pressable onPress={() => { setParty(null); setShowRes(true); }} style={{ marginTop: 28, borderWidth: 2, borderColor: '#fff', paddingVertical: 13, paddingHorizontal: 34, borderRadius: 16 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>See my results</Text>
          </Pressable>
          <Pressable onPress={() => setParty(null)} style={{ marginTop: 14, backgroundColor: '#fff', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 16 }}>
            <Text style={{ color: T.g, fontWeight: '800', fontSize: 18 }}>Keep it up</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}
