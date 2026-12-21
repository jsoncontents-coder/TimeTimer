import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Header, G } from '../ui';
import { testReminder } from '../alarms';
import { askOne, readStatus } from '../PermissionGate';
import { askUpgrade, Crown } from '../plus';
import { applySound, clearAlarmSound, pickSoundFile, previewSound, stopPreview } from '../sound';
import Page from './Page';
import Appearance from '../Appearance';
import { T } from '../theme';
import AppName from '../AppName';

const INK = '#1C2421';
const MUTED = '#7A8580';
const WCOLORS = [['green', 'Green', '#00C16E'], ['blue', 'Blue', '#3B82F6'], ['purple', 'Purple', '#9C6ADE'], ['red', 'Red', '#E5617A'], ['dark', 'Dark', '#2B3A34']];
const STYLE_OPTS = [['alarm', 'Full-screen reminder', 'Opens over everything, with snooze'], ['notification', 'Normal notification', 'A banner in your notifications']];

const PICKS = {
  lead: { title: 'Ring before an activity', opts: [[0, 'At start'], [5, '5 minutes before'], [10, '10 minutes before'], [15, '15 minutes before'], [30, '30 minutes before']], get: (s) => s.lead ?? 10, set: (v) => ({ lead: v }) },
  snooze: { title: 'Snooze length', opts: [[5, '5 minutes'], [10, '10 minutes'], [15, '15 minutes']], get: (s) => s.snooze ?? 5, set: (v) => ({ snooze: v }) },
  mode: { title: 'Alarm type', opts: [['both', 'Sound and vibration'], ['sound', 'Sound only'], ['vibrate', 'Vibration only']], get: (s) => s.alarmMode ?? 'both', set: (v) => ({ alarmMode: v }) },
  cstyle: { title: 'Activity reminder style', opts: STYLE_OPTS, get: (s) => s.classStyle ?? 'alarm', set: (v) => ({ classStyle: v }) },
  tstyle: { title: 'Task reminder style', opts: STYLE_OPTS, get: (s) => s.taskStyle ?? 'alarm', set: (v) => ({ taskStyle: v }) },
  time: { title: 'Time format', opts: [['auto', 'Automatic', 'Follows your phone'], ['12', '12-hour'], ['24', '24-hour']], get: (s) => s.timeMode ?? 'auto', set: (v) => ({ timeMode: v }) },
  wshows: { title: 'Widget shows', opts: [['task', 'Next task'], ['activity', 'Next activity'], ['both', 'Whichever comes first']], get: (s) => s.widgetContent ?? 'task', set: (v) => ({ widgetContent: v }) },
};
const labelOf = (key, s) => {
  const p = PICKS[key];
  const o = p.opts.find((x) => x[0] === p.get(s));
  return o ? o[1] : '';
};

const Head = ({ t }) => <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED, marginTop: 24, marginBottom: 8, marginLeft: 4 }}>{t}</Text>;
const Card = ({ children }) => <View style={{ backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E8ECEA', overflow: 'hidden' }}>{children}</View>;
const Sep = () => <View style={{ height: 1, backgroundColor: '#EEF1EF', marginLeft: 66 }} />;
const Tile = ({ icon, color }) => (
  <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: color + '1F' }}>
    <Ionicons name={icon} size={20} color={color} />
  </View>
);
const NavRow = ({ icon, color, title, value, onPress }) => (
  <Pressable onPress={onPress} android_ripple={{ color: T.light }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, minHeight: 60 }}>
    <Tile icon={icon} color={color} />
    <View style={{ flex: 1, paddingVertical: 12 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: INK }}>{title}</Text>
      {!!value && <Text numberOfLines={1} style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>{value}</Text>}
    </View>
    <Ionicons name="chevron-forward" size={18} color="#B5BDB9" />
  </Pressable>
);
const SwitchRow = ({ icon, color, title, sub, value, onChange }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, minHeight: 60 }}>
    <Tile icon={icon} color={color} />
    <View style={{ flex: 1, paddingVertical: 10 }}>
      <Text style={{ fontSize: 16, fontWeight: '600', color: INK }}>{title}</Text>
      {!!sub && <Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>{sub}</Text>}
    </View>
    <Switch value={value} onValueChange={onChange} trackColor={{ false: '#D5DAD8', true: T.g }} thumbColor="#fff" />
  </View>
);
const PermRow = ({ icon, title, ok, onPress }) => (
  <Pressable onPress={onPress} android_ripple={{ color: T.light }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, minHeight: 60 }}>
    <Tile icon={icon} color="#3B82F6" />
    <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: INK }}>{title}</Text>
    <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: ok ? T.light : '#FFF1E0' }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: ok ? T.dark : '#B35A00' }}>{ok ? 'Allowed' : 'Allow'}</Text>
    </View>
  </Pressable>
);
const OptRow = ({ label, sub, selected, onPress }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 }}>
    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: selected ? T.g : '#C9D0CC', alignItems: 'center', justifyContent: 'center' }}>
      {selected && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: T.g }} />}
    </View>
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 16, color: INK, fontWeight: selected ? '700' : '500' }}>{label}</Text>
      {!!sub && <Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>{sub}</Text>}
    </View>
  </Pressable>
);

export default function Settings({ st, update }) {
  const ins = useSafeAreaInsets();
  const [sheet, setSheet] = useState(null);
  const [rem, setRem] = useState(false);
  const [permPage, setPermPage] = useState(false);
  const [snd, setSnd] = useState(null);
  const [perm, setPerm] = useState({ notif: true, exact: true, fullScreen: true, battery: true });
  const refresh = useCallback(() => { readStatus().then(setPerm).catch(() => {}); }, []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (a) => { if (a === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);
  const on = st.remind !== false;
  const allowed = Object.values(perm).every(Boolean);
  const pick = (key, icon, color) => <NavRow icon={icon} color={color} title={PICKS[key].title} value={labelOf(key, st)} onPress={() => setSheet(key)} />;
  const wcolor = WCOLORS.find((c) => c[0] === (st.widgetTheme ?? 'green')) || WCOLORS[0];
  const P = sheet && PICKS[sheet];
  const chooseSound = () => {
    if (!st.plus) return askUpgrade('feature', 'Your own alarm sound');
    Alert.alert('Alarm sound', st.soundName ? 'Current: ' + st.soundName : 'Using the phone default sound.', [
      { text: 'Choose from my phone', onPress: async () => { try { const f = await pickSoundFile(); if (f) { setSnd(f); previewSound(f.uri); } } catch (e) { Alert.alert('Could not open that file', 'Choose a different audio file.'); } } },
      ...(st.soundName ? [{ text: 'Use phone default', onPress: () => { clearAlarmSound(); update({ soundName: null }); } }] : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };
  const closeSnd = () => { stopPreview(); setSnd(null); };
  const useSnd = () => {
    stopPreview();
    if (!applySound(snd.uri)) return Alert.alert('Could not use that sound', 'Choose a different audio file.');
    update({ soundName: snd.name });
    setSnd(null);
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#F2F4F3' }}>
      <Header title="Settings" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Card>
          <NavRow icon="notifications-outline" color={T.g} title="Reminders" value={st.learnMode ? 'Paused' : on ? 'On' : 'Off'} onPress={() => setRem(true)} />
          <Sep />
          <NavRow icon="shield-checkmark-outline" color="#3B82F6" title="Permissions" value={allowed ? 'All allowed' : 'Some need attention'} onPress={() => setPermPage(true)} />
        </Card>

        <Head t="DISPLAY" />
        <Card>
          {pick('time', 'time-outline', '#3B82F6')}<Sep />
          <SwitchRow icon="list-outline" color={T.g} title="Show next task" sub="On the Today tab and the widget" value={st.showNextTask !== false} onChange={(v) => update({ showNextTask: v })} />
        </Card>

        <Appearance st={st} update={update} />

        <Head t="HOME SCREEN WIDGET" />
        <Card>
          <NavRow icon="color-palette-outline" color={wcolor[2]} title="Widget color" value={wcolor[1]} onPress={() => setSheet('wcolor')} /><Sep />
          {pick('wshows', 'apps-outline', '#9C6ADE')}
        </Card>

        <AppName style={{ textAlign: 'center', color: '#A3ACA8', fontSize: 12, marginTop: 18 }} suffix=" by Hyspa" />
      </ScrollView>

      <Page visible={rem} title="Reminders" onClose={() => setRem(false)}>
        <View style={{ backgroundColor: T.g, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={on ? 'notifications' : 'notifications-off'} size={26} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>{st.learnMode ? 'Reminders are paused' : on ? 'Reminders are on' : 'Reminders are off'}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 13, marginTop: 2 }}>{st.learnMode ? 'Learning mode is on. You remind the app.' : on ? 'Ringing: ' + labelOf('lead', st).toLowerCase() : 'You will not be alerted'}</Text>
          </View>
          <Switch value={on} onValueChange={(v) => update({ remind: v })} trackColor={{ false: 'rgba(255,255,255,0.35)', true: 'rgba(0,0,0,0.28)' }} thumbColor="#fff" />
        </View>

        <Head t="REMINDERS" />
        <Card>
          {pick('lead', 'alarm-outline', T.g)}<Sep />
          {pick('snooze', 'moon-outline', '#9C6ADE')}<Sep />
          {pick('mode', 'volume-high-outline', '#F0A030')}<Sep />
          <NavRow icon="musical-notes-outline" color="#F0A030" title="Alarm sound" value={st.plus ? (st.soundName || 'Phone default') : 'Plus'} onPress={chooseSound} /><Sep />
          {pick('cstyle', 'calendar-outline', '#3B82F6')}<Sep />
          {pick('tstyle', 'checkbox-outline', '#E5617A')}<Sep />
          <SwitchRow icon="timer-outline" color={T.g} title="Notify when a time is over" sub="A banner when an activity or task ends" value={st.notifyEnd !== false} onChange={(v) => update({ notifyEnd: v })} />
        </Card>

        <Pressable onPress={async () => { await testReminder(st.alarmMode ?? 'both'); }} style={{ marginTop: 24, padding: 15, borderRadius: 14, borderWidth: 1.5, borderColor: T.g, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          <Ionicons name="flash-outline" size={20} color={T.g} />
          <Text style={{ color: T.g, fontWeight: '700', fontSize: 16 }}>Send a test reminder</Text>
        </Pressable>
      </Page>

      <Page visible={permPage} title="Permissions" onClose={() => setPermPage(false)}>
        <Text style={{ fontSize: 14, color: '#555', lineHeight: 21, marginBottom: 4 }}>Reminders only work on time when these are allowed. Tap one to allow it.</Text>
        <Card>
          <PermRow icon="notifications-outline" title="Notifications" ok={perm.notif} onPress={() => askOne('notif')} /><Sep />
          <PermRow icon="alarm-outline" title="Alarms and reminders" ok={perm.exact} onPress={() => askOne('exact')} /><Sep />
          <PermRow icon="phone-portrait-outline" title="Full-screen reminders" ok={perm.fullScreen} onPress={() => askOne('fullScreen')} /><Sep />
          <PermRow icon="battery-charging-outline" title="Battery" ok={perm.battery} onPress={() => askOne('battery')} />
        </Card>
      </Page>

      <Modal visible={!!snd} transparent animationType="fade" onRequestClose={closeSnd}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 22 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: INK }}>Listen first</Text>
            <Text numberOfLines={2} style={{ fontSize: 15, color: MUTED, marginTop: 8 }}>{snd ? snd.name : ''}</Text>
            <Text style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>The preview uses your media volume.</Text>
            <Pressable onPress={() => snd && previewSound(snd.uri)} style={{ marginTop: 18, padding: 13, borderRadius: 14, borderWidth: 1.5, borderColor: T.g, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
              <Ionicons name="play" size={18} color={T.g} /><Text style={{ color: T.g, fontWeight: '700', fontSize: 16 }}>Play again</Text>
            </Pressable>
            <Pressable onPress={useSnd} style={{ marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Use this sound</Text>
            </Pressable>
            <Pressable onPress={closeSnd} style={{ padding: 14, alignItems: 'center' }}>
              <Text style={{ color: MUTED, fontWeight: '700', fontSize: 15 }}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }} onPress={() => setSheet(null)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 24 + ins.bottom }}>
            <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#DDD' }} /></View>
            <Text style={{ fontSize: 18, fontWeight: '700', color: INK, padding: 20, paddingBottom: 8 }}>{sheet === 'wcolor' ? 'Widget color' : P ? P.title : ''}</Text>
            <ScrollView style={{ maxHeight: 420 }}>
              {sheet === 'wcolor' ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, padding: 20 }}>
                  {WCOLORS.map(([k, name, c]) => {
                    const sel = k === (st.widgetTheme ?? 'green');
                    return (
                      <Pressable key={k} onPress={() => { if (k !== 'green' && !st.plus) { setSheet(null); setTimeout(() => askUpgrade('feature', 'Widget colors'), 350); return; } update({ widgetTheme: k }); setSheet(null); }} accessibilityLabel={name}
                        style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 3, borderColor: sel ? INK : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
                          {sel && <Ionicons name="checkmark" size={22} color="#fff" />}
                        </View>
                        {k !== 'green' && !st.plus && <View style={{ position: 'absolute', top: -6, right: -6, backgroundColor: '#fff', borderRadius: 10, padding: 2 }}><Crown size={14} /></View>}
                      </Pressable>
                    );
                  })}
                </View>
              ) : P ? P.opts.map(([k, label, sub]) => (
                <OptRow key={String(k)} label={label} sub={sub} selected={P.get(st) === k} onPress={() => { update(P.set(k)); setSheet(null); }} />
              )) : null}
            </ScrollView>
            <Pressable onPress={() => setSheet(null)} style={{ margin: 16, marginBottom: 0, padding: 14, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Done</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
