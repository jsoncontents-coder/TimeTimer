import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, Share, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { AuthPanel } from './AuthScreen';
import { fetchShared, publishTimetable, stopSharing } from './share';
import { askUpgrade } from './plus';
import { fmt12 } from './timefmt';
import { APP_LINK } from './config';
import { T } from './theme';
import KeyboardScroll from './KeyboardScroll';

const G = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';

const Shell = ({ title, onClose, active, children }) => (
  <View style={{ flex: 1, backgroundColor: '#F2F4F3' }}>
    <View style={{ backgroundColor: T.g, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
      <Pressable hitSlop={10} onPress={onClose}><Ionicons name="close" size={26} color="#fff" /></Pressable>
      <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '700', marginRight: 26 }}>{title}</Text>
    </View>
    <KeyboardScroll active={active} contentContainerStyle={{ paddingBottom: 40 }}>{children}</KeyboardScroll>
  </View>
);
const Notice = ({ text }) => (
  <View style={{ margin: 16, backgroundColor: '#FFF3E0', borderRadius: 14, padding: 14 }}>
    <Text style={{ color: '#8A5200', fontSize: 14, lineHeight: 20 }}>{text}</Text>
  </View>
);
const Big = ({ icon, label, onPress, busy, outline }) => (
  <Pressable disabled={busy} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 15, borderRadius: 14, marginTop: 12, backgroundColor: outline ? '#fff' : T.g, borderWidth: outline ? 1.5 : 0, borderColor: T.g }}>
    {busy ? <ActivityIndicator color={outline ? T.g : '#fff'} /> : <Ionicons name={icon} size={20} color={outline ? T.g : '#fff'} />}
    <Text style={{ fontSize: 16, fontWeight: '700', color: outline ? T.g : '#fff' }}>{label}</Text>
  </Pressable>
);
const Tick = ({ on, title, sub, color, onPress }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
    <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? T.g : '#B5BDB9'} />
    <View style={{ width: 5, alignSelf: 'stretch', borderRadius: 3, backgroundColor: color || '#C9D0CC' }} />
    <View style={{ flex: 1 }}>
      <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '600', color: INK }}>{title}</Text>
      {!!sub && <Text numberOfLines={1} style={{ fontSize: 12, color: MUTED }}>{sub}</Text>}
    </View>
  </Pressable>
);
const taskSub = (t) => 'Task' + (t.due ? ' \u00B7 ' + fmt12(t.due.time) : '');

export function ShareModal({ visible, onClose, st, update }) {
  const { user, configured } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [off, setOff] = useState({});
  const code = st.shareCode;
  useEffect(() => { if (visible) setOff({}); }, [visible]);

  const chosenC = st.classes.filter((c) => !off['c' + c.id]);
  const chosenT = st.tasks.filter((t) => !off['t' + t.id]);
  const n = chosenC.length + chosenT.length;
  const total = st.classes.length + st.tasks.length;
  const flip = (k) => { setOff((o) => ({ ...o, [k]: !o[k] })); setMsg(''); };
  const all = () => setOff({});
  const none = () => {
    const o = {};
    st.classes.forEach((c) => { o['c' + c.id] = true; });
    st.tasks.forEach((t) => { o['t' + t.id] = true; });
    setOff(o);
  };

  const publish = async () => {
    if (!st.plus) return askUpgrade('feature', 'Sharing your timetable');
    if (!n) return setMsg('Tick at least one activity or task to share.');
    setBusy(true);
    setMsg('');
    try {
      const c = await publishTimetable(user, st, code, { classes: chosenC, tasks: chosenT });
      update({ shareCode: c });
      setMsg(code ? 'Your shared copy is up to date.' : 'Your timetable is ready to share.');
    } catch (e) {
      setMsg('Could not share right now. Check your internet and try again.');
    }
    setBusy(false);
  };
  const send = () => Share.share({
    message: 'Join my timetable "' + (st.title || 'My timetable') + '" on TimerScheduler. Open TimerScheduler, go to More, tap "Join a timetable" and enter this code: ' + code + '\nGet the app: ' + APP_LINK,
  }).catch(() => {});
  const stop = () => Alert.alert('Stop sharing?', 'The code will stop working. People who already added your timetable keep their copy.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Stop sharing', style: 'destructive', onPress: async () => { try { await stopSharing(code); } catch (e) {} update({ shareCode: null }); setMsg(''); } },
  ]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <Shell title="Share my timetable" onClose={onClose} active={visible}>
        {!configured ? (
          <Notice text="Sharing is not set up in this build yet." />
        ) : !user ? (
          <AuthPanel title="Create an account to share" sub="Sharing needs a free account so your shared timetable stays yours. Everything else works without one." onDone={() => {}} />
        ) : (
          <View style={{ padding: 16 }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 18 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED }}>CHOOSE WHAT TO SHARE</Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: INK, marginTop: 6 }}>{st.title || 'My timetable'}</Text>
              <Text style={{ fontSize: 13, color: MUTED, marginTop: 4 }}>{n + ' of ' + total + ' selected. Only ticked items are shared. Your settings and progress are never shared.'}</Text>
              <View style={{ flexDirection: 'row', gap: 18, marginTop: 10 }}>
                <Pressable onPress={all}><Text style={{ color: T.g, fontWeight: '700' }}>Select all</Text></Pressable>
                <Pressable onPress={none}><Text style={{ color: T.g, fontWeight: '700' }}>Select none</Text></Pressable>
              </View>
              {total === 0 && <Text style={{ color: MUTED, marginTop: 12 }}>Nothing to share yet. Add activities or tasks first.</Text>}
              {st.classes.map((c) => <Tick key={'c' + c.id} on={!off['c' + c.id]} title={c.subject} sub={'Activity \u00B7 ' + fmt12(c.start)} color={c.color} onPress={() => flip('c' + c.id)} />)}
              {st.tasks.map((t) => <Tick key={'t' + t.id} on={!off['t' + t.id]} title={t.text} sub={taskSub(t)} onPress={() => flip('t' + t.id)} />)}
            </View>
            {code ? (
              <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 18, marginTop: 12, alignItems: 'center' }}>
                <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED }}>SHARE CODE</Text>
                <Text selectable style={{ fontSize: 36, fontWeight: '800', letterSpacing: 4, color: T.g, marginTop: 6 }}>{code}</Text>
                <Text style={{ fontSize: 13, color: MUTED, textAlign: 'center', marginTop: 6 }}>Anyone with this code can add a copy of what you shared.</Text>
              </View>
            ) : null}
            {code ? <Big icon="share-social-outline" label="Send the code" onPress={send} /> : null}
            <Big icon={code ? 'refresh-outline' : 'cloud-upload-outline'} label={code ? 'Update shared copy' : 'Create share code'} onPress={publish} busy={busy} outline={!!code} />
            {code ? <Pressable onPress={stop} style={{ padding: 16, alignItems: 'center' }}><Text style={{ color: '#D33', fontWeight: '600' }}>Stop sharing</Text></Pressable> : null}
            {!!msg && <Text style={{ textAlign: 'center', color: msg.startsWith('Could not') || msg.startsWith('Tick at least') ? '#D33' : T.dark, marginTop: 12 }}>{msg}</Text>}
          </View>
        )}
      </Shell>
    </Modal>
  );
}

export function JoinModal({ visible, onClose, st, update }) {
  const { configured } = useAuth();
  const [code, setCode] = useState('');
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [off, setOff] = useState({});

  const close = () => { setCode(''); setFound(null); setMsg(''); setOff({}); onClose(); };
  const look = async () => {
    setBusy(true);
    setMsg('');
    setFound(null);
    setOff({});
    try {
      setFound(await fetchShared(code));
    } catch (e) {
      setMsg(e && e.message === 'missing' ? 'No timetable found with that code. Check it and try again.' : e && e.message === 'short' ? 'Type the full code.' : 'Could not look that up. Check your internet.');
    }
    setBusy(false);
  };
  const flip = (k) => { setOff((o) => ({ ...o, [k]: !o[k] })); setMsg(''); };
  const fc = (found && found.classes) || [];
  const ft = (found && found.tasks) || [];
  const picked = fc.filter((_, i) => !off['c' + i]).length + ft.filter((_, i) => !off['t' + i]).length;

  const accept = () => {
    const from = found.ownerName || 'a friend';
    const base = Date.now();
    const chosen = [];
    fc.forEach((c, i) => { if (!off['c' + i]) chosen.push({ id: 'r' + base + 'c' + i, kind: 'c', from, v: c }); });
    ft.forEach((t, i) => { if (!off['t' + i]) chosen.push({ id: 'r' + base + 't' + i, kind: 't', from, v: t }); });
    if (!chosen.length) return setMsg('Tick at least one item to accept.');
    update({ received: [...(st.received || []), ...chosen] });
    close();
    Alert.alert('Saved to Templates', chosen.length + (chosen.length === 1 ? ' item is' : ' items are') + ' waiting under Received. Open More, then Templates, and tap + to add them to your plan.');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <Shell title="Join a timetable" onClose={close} active={visible}>
        {!configured ? (
          <Notice text="Joining is not set up in this build yet." />
        ) : (
          <View style={{ padding: 16 }}>
            <Text style={{ fontSize: 15, color: MUTED, lineHeight: 22 }}>Enter the code a friend sent you. You do not need an account to join.</Text>
            <TextInput value={code} onChangeText={(v) => { setCode(v.toUpperCase()); setMsg(''); setFound(null); }} autoCapitalize="characters" autoCorrect={false} maxLength={8} placeholder="ABCD2345" placeholderTextColor="#B5BDB9"
              style={{ marginTop: 14, borderWidth: 1.5, borderColor: '#DDD', borderRadius: 14, padding: 14, fontSize: 28, fontWeight: '800', letterSpacing: 4, textAlign: 'center', color: INK, backgroundColor: '#fff' }} />
            <Big icon="search-outline" label="Find timetable" onPress={look} busy={busy} />
            {!!msg && <Text style={{ textAlign: 'center', color: '#D33', marginTop: 12 }}>{msg}</Text>}
            {found && (
              <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 18, marginTop: 16 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED }}>FOUND</Text>
                <Text style={{ fontSize: 20, fontWeight: '800', color: INK, marginTop: 6 }}>{found.title}</Text>
                <Text style={{ fontSize: 14, color: MUTED, marginTop: 4 }}>{'By ' + (found.ownerName || 'a friend') + ' \u00B7 ' + fc.length + ' activities' + (ft.length ? ' \u00B7 ' + ft.length + ' tasks' : '')}</Text>
                <Text style={{ fontSize: 13, color: MUTED, marginTop: 8 }}>Tick what you want to receive.</Text>
                {fc.map((c, i) => <Tick key={'c' + i} on={!off['c' + i]} title={c.subject} sub={'Activity \u00B7 ' + fmt12(c.start)} color={c.color} onPress={() => flip('c' + i)} />)}
                {ft.map((t, i) => <Tick key={'t' + i} on={!off['t' + i]} title={t.text} sub={taskSub(t)} onPress={() => flip('t' + i)} />)}
                <Big icon="download-outline" label={'Accept ' + picked + (picked === 1 ? ' item' : ' items')} onPress={accept} />
              </View>
            )}
          </View>
        )}
      </Shell>
    </Modal>
  );
}
