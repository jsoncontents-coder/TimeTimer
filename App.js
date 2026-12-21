import { useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AppState, View, Text, Pressable } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Today from './src/screens/Today';
import Timetable from './src/screens/Timetable';
import AddClass from './src/screens/AddClass';
import Splash from './src/screens/Splash';
import Tasks from './src/screens/Tasks';
import Settings from './src/screens/Settings';
import More from './src/screens/More';
import FirstRun from './src/FirstRun';
import CoachHost from './src/Coach';
import { G } from './src/ui';
import { load, save, initial, ymd, bumpHabit } from './src/data';
import { setupAlarms, scheduleAll } from './src/alarms';
import { setTimeFormat } from './src/timefmt';
import { AuthProvider } from './src/auth';
import { AuthGate } from './src/AuthScreen';
import BillingHost from './src/billing';
import PolarHost from './src/polar';
import UpgradeHost from './src/UpgradeHost';
import { atLimit, askUpgrade } from './src/plus';
import { applyTheme } from './src/theme';
import { T } from './src/theme';
import ToastHost from './src/Toast';

const TABS = [['today', 'Today', 'today-outline'], ['time', 'Timetable', 'calendar-outline'], ['tasks', 'Tasks', 'checkbox-outline'], ['settings', 'Settings', 'settings-outline'], ['more', 'More', 'ellipsis-horizontal']];

function Main() {
  const insets = useSafeAreaInsets();
  const [st0, setSt] = useState(initial);
  // Learning mode is a Plus feature: without Plus it is switched off everywhere.
  const st = useMemo(() => ({ ...st0, learnMode: st0.plus ? st0.learnMode : false, yearly: !!(st0.plus && (st0.plusYearly || st0.plusPolarYearly)) }), [st0]);
  applyTheme(st.yearly ? st.appTheme : 'green');
  const [ready, setReady] = useState(false);
  const [splash, setSplash] = useState(true);
  const [date, setDate] = useState(ymd(new Date()));
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState('today');
  const lastDay = useRef(ymd(new Date()));
  useEffect(() => { load().then((s) => { setSt(s); setReady(true); }); setupAlarms().catch(() => {}); }, []);
  useEffect(() => { if (ready) save(st); }, [st, ready]);
  useEffect(() => { if (ready) scheduleAll(st).catch(() => {}); }, [st.classes, st.tasks, st.lead, st.remind, st.snooze, st.alarmMode, st.notifyEnd, st.showNextTask, st.timeMode, st.classStyle, st.taskStyle, st.widgetTheme, st.widgetContent, st.widgetFx, st.yearly, st.learnMode, st.doneAct, ready, tick]);
  useEffect(() => {
    const roll = (force) => {
      const t = ymd(new Date());
      const prev = lastDay.current;
      if (t !== prev) {
        setDate((d) => (d === prev ? t : d));
        lastDay.current = t;
        force = true;
      }
      if (force) setTick((n) => n + 1);
    };
    const i = setInterval(() => roll(false), 30000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && roll(true));
    return () => { clearInterval(i); sub.remove(); };
  }, []);
  const update = (p) => setSt((cur) => ({ ...cur, ...p }));
  setTimeFormat(st.timeMode ?? 'auto');
  if (splash) return <Splash onDone={() => setSplash(false)} />;
  if (!ready) return null;
  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />
      <FirstRun st={st} update={update} ready={ready} />
      <AuthGate st={st} update={update} ready={ready} />
      <BillingHost update={update} />
      <PolarHost st={st} update={update} />
      <UpgradeHost st={st} />
      <CoachHost st={st} update={update} ready={ready} />
      <View style={{ flex: 1 }}>
        {tab === 'today' && <Today st={st} update={update} />}
        {tab === 'time' && <Timetable st={st} update={update} date={date} setDate={setDate} onAdd={() => { if (atLimit(st, 'classes')) return askUpgrade('limit', 'activities'); setEditing(null); setAdding(true); }} onEdit={(c) => { setEditing(c); setAdding(true); }} />}
        {tab === 'tasks' && <Tasks st={st} update={update} />}
        {tab === 'settings' && <Settings st={st} update={update} />}
        {tab === 'more' && <More st={st} update={update} goTime={() => setTab('time')} />}
      </View>
      <View style={{ flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#E5E5E5', paddingBottom: Math.max(10, insets.bottom) }}>
        {TABS.map(([k, t, i]) => (
          <Pressable key={k} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }} onPress={() => setTab(k)}>
            <Ionicons name={i} size={24} color={tab === k ? T.g : '#888'} />
            <Text style={{ fontSize: 11, marginTop: 2, color: tab === k ? T.g : '#888' }}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <ToastHost bottom={Math.max(10, insets.bottom) + 70} />
      <AddClass st={st} visible={adding} date={date} edit={editing} onClose={() => { setAdding(false); setEditing(null); }}
        onSave={(c) => {
          update({ classes: editing ? st.classes.map((x) => (x.id === c.id ? c : x)) : [...st.classes, c], ...(editing ? {} : { habits: bumpHabit(st, 'c', c) }) });
          setAdding(false);
          setEditing(null);
        }} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Main />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
