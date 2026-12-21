import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Page from './screens/Page';
import Avatar from './Avatar';
import { authApi, useAuth } from './auth';
import { G } from './ui';
import { T } from './theme';

const field = { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, fontSize: 16, color: '#222', backgroundColor: '#fff', marginBottom: 8 };
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

const Card = ({ title, current, open, onToggle, actionLabel = 'Edit', children }) => (
  <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#7A8580' }}>{title}</Text>
      {!!onToggle && (
        <Pressable onPress={onToggle} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name={open ? 'close' : 'create-outline'} size={16} color={T.g} />
          <Text style={{ color: T.g, fontWeight: '700' }}>{open ? 'Cancel' : actionLabel}</Text>
        </Pressable>
      )}
    </View>
    {current !== undefined && <Text style={{ fontSize: 16, color: '#222', marginTop: 8 }}>{current || 'Not set'}</Text>}
    {open && <View style={{ marginTop: 12 }}>{children}</View>}
  </View>
);
const Btn = ({ label, onPress, busy }) => (
  <Pressable disabled={busy} onPress={onPress} style={{ padding: 13, borderRadius: 12, backgroundColor: T.g, alignItems: 'center' }}>
    {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{label}</Text>}
  </Pressable>
);
const Note = ({ m }) => (m ? <Text style={{ marginTop: 8, color: m.ok ? T.dark : '#D33' }}>{m.t}</Text> : null);
const In = (p) => <TextInput placeholderTextColor="#999" autoCapitalize="none" autoCorrect={false} style={field} {...p} />;

export default function ProfileEditor({ visible, onClose, st, update }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(null);
  const [f, setF] = useState({});
  const [busy, setBusy] = useState('');
  const [m, setM] = useState({});
  const pass = authApi.hasPassword(user);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => { if (visible) { setOpen(null); setF({}); setM({}); } }, [visible, user]);
  if (!user) return null;
  const toggle = (k) => () => { setOpen(open === k ? null : k); setF({}); setM({}); };
  const fail = (k, t) => setM((x) => ({ ...x, [k]: { ok: false, t } }));

  const run = async (key, fn, okText) => {
    setBusy(key);
    setM((x) => ({ ...x, [key]: null }));
    try { await fn(); setM((x) => ({ ...x, [key]: { ok: true, t: okText } })); setOpen(null); setF({}); }
    catch (e) { fail(key, authApi.nice(e)); }
    finally { setBusy(''); }
  };

  const curName = user.displayName || '';
  const nameDirty = !!(f.name || '').trim() && (f.name || '').trim() !== curName;
  const saveName = () => {
    if (curName && !same(f.oldName, curName)) return fail('name', 'The old name you typed does not match.');
    run('name', () => authApi.updateName(f.name), 'Name saved.');
  };

  const curAbout = st.about || '';
  const aboutDirty = f.about !== undefined && f.about !== curAbout;
  const saveAbout = () => {
    if (curAbout && !same(f.oldAbout, curAbout)) return fail('about', 'The old note you typed does not match.');
    update({ about: f.about || '' });
    setM((x) => ({ ...x, about: { ok: true, t: 'Saved.' } }));
    setOpen(null);
    setF({});
  };

  const emailDirty = !!(f.email || '').trim() && !same(f.email, user.email);
  const saveEmail = () => {
    if (!same(f.oldEmail, user.email)) return fail('email', 'The old email you typed does not match.');
    if (!f.cur) return fail('email', 'Type your current password.');
    run('email', () => authApi.changeEmail(f.cur, f.email), 'Check your new email and tap the link to confirm the change.');
  };

  const pwDirty = !!f.pw;
  const savePw = () => {
    if (pass && !f.cur) return fail('pw', 'Type your current password.');
    if (!pass && !same(f.oldEmail, user.email)) return fail('pw', 'Type your account email to confirm.');
    if ((f.pw || '').length < 6) return fail('pw', 'Use a password with at least 6 characters.');
    if (f.pw !== f.pw2) return fail('pw', 'The two passwords do not match.');
    run('pw', () => (pass ? authApi.changePassword(f.cur, f.pw) : authApi.setPassword(f.pw)), pass ? 'Password changed.' : 'Password set. You can now sign in with your email too.');
  };

  const deleteAccount = () => Alert.alert(
    'Delete your account?',
    'This permanently deletes your account, shared timetables, and cloud backup. This cannot be undone.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete account', style: 'destructive', onPress: async () => {
        setBusy('delete');
        try {
          await authApi.remove();
          update({ shareCode: null, plus: false, plusYearly: false, plusPolar: false, plusPolarYearly: false });
          onClose();
          Alert.alert('Account deleted', 'Your account has been removed.');
        } catch (e) {
          Alert.alert('Could not delete account', authApi.nice(e));
        } finally {
          setBusy('');
        }
      } },
    ],
  );

  return (
    <Page visible={visible} title="Edit profile" onClose={onClose}>
      <View style={{ alignItems: 'center', marginBottom: 14 }}>
        <Avatar size={96} editable />
      </View>
      <Text style={{ fontSize: 13, color: '#555', marginBottom: 10 }}>Enter the current value before saving a change.</Text>

      <Card title="NAME" current={curName} open={open === 'name'} onToggle={toggle('name')}>
        {!!curName && <In value={f.oldName || ''} onChangeText={set('oldName')} placeholder="Type your current name" />}
        <In value={f.name || ''} onChangeText={set('name')} placeholder="New name" maxLength={40} autoCapitalize="words" />
        {nameDirty && <Btn label="Save name" onPress={saveName} busy={busy === 'name'} />}
        <Note m={m.name} />
      </Card>
      {open !== 'name' && <Note m={m.name} />}

      <Card title="ABOUT ME (OPTIONAL)" current={curAbout} open={open === 'about'} onToggle={toggle('about')} actionLabel="Change">
        {!!curAbout && <In value={f.oldAbout || ''} onChangeText={set('oldAbout')} placeholder="Type your current note" />}
        <In value={f.about ?? ''} onChangeText={set('about')} placeholder="School, work or a short note" maxLength={120} multiline />
        {aboutDirty && <Btn label="Save" onPress={saveAbout} />}
        <Note m={m.about} />
      </Card>
      {open !== 'about' && <Note m={m.about} />}

      <Card title="EMAIL" current={user.email} open={open === 'email'} onToggle={pass ? toggle('email') : null} actionLabel="Change">
        <In value={f.oldEmail || ''} onChangeText={set('oldEmail')} placeholder="Type your current email" keyboardType="email-address" />
        <In value={f.email || ''} onChangeText={set('email')} placeholder="New email" keyboardType="email-address" />
        <In value={f.cur || ''} onChangeText={set('cur')} placeholder="Current password" secureTextEntry />
        {emailDirty && <Btn label="Change email" onPress={saveEmail} busy={busy === 'email'} />}
        <Note m={m.email} />
      </Card>
      {!pass && <Text style={{ fontSize: 12, color: '#7A8580', marginTop: -6, marginBottom: 12 }}>This email comes from your Google account.</Text>}

      <Card title={pass ? 'PASSWORD' : 'SET A PASSWORD'} current={pass ? 'Password set' : 'No password yet'} open={open === 'pw'} onToggle={toggle('pw')} actionLabel="Change">
        {pass
          ? <In value={f.cur || ''} onChangeText={set('cur')} placeholder="Current password" secureTextEntry />
          : <In value={f.oldEmail || ''} onChangeText={set('oldEmail')} placeholder="Type your account email to confirm" keyboardType="email-address" />}
        <In value={f.pw || ''} onChangeText={set('pw')} placeholder="New password" secureTextEntry />
        <In value={f.pw2 || ''} onChangeText={set('pw2')} placeholder="Repeat new password" secureTextEntry />
        {pwDirty && <Btn label={pass ? 'Change password' : 'Set password'} onPress={savePw} busy={busy === 'pw'} />}
        <Note m={m.pw} />
      </Card>
      {open !== 'pw' && <Note m={m.pw} />}

      <Pressable disabled={!!busy} onPress={deleteAccount} style={{ borderWidth: 1, borderColor: '#D33', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 8, marginBottom: 24 }}>
        <Text style={{ color: '#D33', fontWeight: '700', fontSize: 15 }}>{busy === 'delete' ? 'Deleting account…' : 'Delete account'}</Text>
      </Pressable>
    </Page>
  );
}
