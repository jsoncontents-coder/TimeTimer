import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { AuthPanel } from './AuthScreen';
import { fetchShared, mergeShared, publishTimetable, stopSharing } from './share';
import { APP_LINK } from './config';

const G = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';

const Shell = ({ title, onClose, children }) => (
  <View style={{ flex: 1, backgroundColor: '#F2F4F3' }}>
    <View style={{ backgroundColor: G, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
      <Pressable hitSlop={10} onPress={onClose}><Ionicons name="close" size={26} color="#fff" /></Pressable>
      <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '700', marginRight: 26 }}>{title}</Text>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>{children}</ScrollView>
  </View>
);
const Notice = ({ text }) => (
  <View style={{ margin: 16, backgroundColor: '#FFF3E0', borderRadius: 14, padding: 14 }}>
    <Text style={{ color: '#8A5200', fontSize: 14, lineHeight: 20 }}>{text}</Text>
  </View>
);
const Big = ({ icon, label, onPress, busy, outline }) => (
  <Pressable disabled={busy} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 15, borderRadius: 14, marginTop: 12, backgroundColor: outline ? '#fff' : G, borderWidth: outline ? 1.5 : 0, borderColor: G }}>
    {busy ? <ActivityIndicator color={outline ? G : '#fff'} /> : <Ionicons name={icon} size={20} color={outline ? G : '#fff'} />}
    <Text style={{ fontSize: 16, fontWeight: '700', color: outline ? G : '#fff' }}>{label}</Text>
  </Pressable>
);

export function ShareModal({ visible, onClose, st, update }) {
  const { user, configured } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const code = st.shareCode;
  const n = st.classes.length;

  const publish = async () => {
    if (!n) return setMsg('Add some activities first, then share.');
    setBusy(true);
    setMsg('');
    try {
      const c = await publishTimetable(user, st, code);
      update({ shareCode: c });
      setMsg(code ? 'Your shared copy is up to date.' : 'Your timetable is ready to share.');
    } catch (e) {
      setMsg('Could not share right now. Check your internet and try again.');
    }
    setBusy(false);
  };
  const send = () => Share.share({
    message: 'Join my timetable "' + (st.title || 'My timetable') + '" on TimeTimer. Open TimeTimer, go to More, tap "Join a timetable" and enter this code: ' + code + '\nGet the app: ' + APP_LINK,
  }).catch(() => {});
  const stop = () => Alert.alert('Stop sharing?', 'The code will stop working. People who already added your timetable keep their copy.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Stop sharing', style: 'destructive', onPress: async () => { try { await stopSharing(code); } catch (e) {} update({ shareCode: null }); setMsg(''); } },
  ]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <Shell title="Share my timetable" onClose={onClose}>
        {!configured ? (
          <Notice text="Sharing is not set up in this build yet." />
        ) : !user ? (
          <AuthPanel title="Create an account to share" sub="Sharing needs a free account so your shared timetable stays yours. Everything else works without one." onDone={() => {}} />
        ) : (
          <View style={{ padding: 16 }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 18 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED }}>WHAT YOU SHARE</Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: INK, marginTop: 6 }}>{st.title || 'My timetable'}</Text>
              <Text style={{ fontSize: 14, color: MUTED, marginTop: 4 }}>{n + (n === 1 ? ' activity' : ' activities') + ' with times, repeats and steps. Your tasks and settings are not shared.'}</Text>
            </View>
            {code ? (
              <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 18, marginTop: 12, alignItems: 'center' }}>
                <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: MUTED }}>SHARE CODE</Text>
                <Text selectable style={{ fontSize: 36, fontWeight: '800', letterSpacing: 4, color: G, marginTop: 6 }}>{code}</Text>
                <Text style={{ fontSize: 13, color: MUTED, textAlign: 'center', marginTop: 6 }}>Anyone with this code can add a copy of your timetable.</Text>
              </View>
            ) : null}
            {code ? <Big icon="share-social-outline" label="Send the code" onPress={send} /> : null}
            <Big icon={code ? 'refresh-outline' : 'cloud-upload-outline'} label={code ? 'Update shared copy' : 'Create share code'} onPress={publish} busy={busy} outline={!!code} />
            {code ? <Pressable onPress={stop} style={{ padding: 16, alignItems: 'center' }}><Text style={{ color: '#D33', fontWeight: '600' }}>Stop sharing</Text></Pressable> : null}
            {!!msg && <Text style={{ textAlign: 'center', color: msg.startsWith('Could not') || msg.startsWith('Add some') ? '#D33' : '#0B7A55', marginTop: 12 }}>{msg}</Text>}
          </View>
        )}
      </Shell>
    </Modal>
  );
}

export function JoinModal({ visible, onClose, st, update, goTime }) {
  const { configured } = useAuth();
  const [code, setCode] = useState('');
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const close = () => { setCode(''); setFound(null); setMsg(''); onClose(); };
  const look = async () => {
    setBusy(true);
    setMsg('');
    setFound(null);
    try {
      setFound(await fetchShared(code));
    } catch (e) {
      setMsg(e && e.message === 'missing' ? 'No timetable found with that code. Check it and try again.' : e && e.message === 'short' ? 'Type the full code.' : 'Could not look that up. Check your internet.');
    }
    setBusy(false);
  };
  const add = () => {
    const { list, added, skipped } = mergeShared(st, found);
    update({ classes: list });
    Alert.alert('Timetable added', added + ' activities added.' + (skipped ? ' ' + skipped + ' skipped because the time is already taken.' : ''));
    close();
    if (goTime) goTime();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <Shell title="Join a timetable" onClose={close}>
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
                <Text style={{ fontSize: 14, color: MUTED, marginTop: 4 }}>{'By ' + (found.ownerName || 'a friend') + ' \u00B7 ' + (found.classes || []).length + ' activities'}</Text>
                {(found.classes || []).slice(0, 6).map((c, i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                    <View style={{ width: 6, height: 28, borderRadius: 3, backgroundColor: c.color || G }} />
                    <Text style={{ flex: 1, fontSize: 15, color: INK }}>{c.subject}</Text>
                    <Text style={{ fontSize: 13, color: MUTED }}>{c.start}</Text>
                  </View>
                ))}
                <Big icon="add-circle-outline" label="Add to my timetable" onPress={add} />
              </View>
            )}
          </View>
        )}
      </Shell>
    </Modal>
  );
}
