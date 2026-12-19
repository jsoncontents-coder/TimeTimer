import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import Page from './screens/Page';
import Avatar from './Avatar';
import { authApi, useAuth } from './auth';
import { G } from './ui';

const field = { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, fontSize: 16, color: '#222', backgroundColor: '#fff', marginBottom: 8 };
const Card = ({ title, children }) => (
  <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12 }}>
    <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#7A8580', marginBottom: 10 }}>{title}</Text>
    {children}
  </View>
);
const Btn = ({ label, onPress, busy }) => (
  <Pressable disabled={busy} onPress={onPress} style={{ padding: 13, borderRadius: 12, backgroundColor: G, alignItems: 'center' }}>
    {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{label}</Text>}
  </Pressable>
);
const Note = ({ m }) => (m ? <Text style={{ marginTop: 8, color: m.ok ? '#0B7A55' : '#D33' }}>{m.t}</Text> : null);

export default function ProfileEditor({ visible, onClose, st, update }) {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState('');
  const [m, setM] = useState({});
  const pass = authApi.hasPassword(user);

  useEffect(() => { if (visible && user) { setName(user.displayName || ''); setEmail(''); setCur(''); setPw(''); setPw2(''); setM({}); } }, [visible, user]);
  if (!user) return null;

  const run = async (key, fn, okText) => {
    setBusy(key);
    setM((x) => ({ ...x, [key]: null }));
    try { await fn(); setM((x) => ({ ...x, [key]: { ok: true, t: okText } })); }
    catch (e) { setM((x) => ({ ...x, [key]: { ok: false, t: authApi.nice(e) } })); }
    finally { setBusy(''); }
  };
  const saveName = () => (name.trim() ? run('name', () => authApi.updateName(name), 'Name saved.') : setM((x) => ({ ...x, name: { ok: false, t: 'Type a name.' } })));
  const saveEmail = () => {
    if (!email.trim() || !cur) return setM((x) => ({ ...x, email: { ok: false, t: 'Type the new email and your current password.' } }));
    run('email', () => authApi.changeEmail(cur, email), 'Check your new email and tap the link to confirm the change.');
  };
  const savePw = () => {
    if (pw.length < 6) return setM((x) => ({ ...x, pw: { ok: false, t: 'Use a password with at least 6 characters.' } }));
    if (pw !== pw2) return setM((x) => ({ ...x, pw: { ok: false, t: 'The two passwords do not match.' } }));
    if (pass && !cur) return setM((x) => ({ ...x, pw: { ok: false, t: 'Type your current password.' } }));
    run('pw', () => (pass ? authApi.changePassword(cur, pw) : authApi.setPassword(pw)), pass ? 'Password changed.' : 'Password set. You can now sign in with your email too.');
  };

  return (
    <Page visible={visible} title="Edit profile" onClose={onClose}>
      <View style={{ alignItems: 'center', marginBottom: 14 }}>
        <Avatar size={96} editable />
        <Text style={{ fontSize: 12, color: '#7A8580', marginTop: 8 }}>Tap + to change your picture. It stays on this phone.</Text>
      </View>
      <Card title="NAME">
        <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor="#999" maxLength={40} style={field} />
        <Btn label="Save name" onPress={saveName} busy={busy === 'name'} />
        <Note m={m.name} />
      </Card>
      <Card title="ABOUT ME (OPTIONAL)">
        <TextInput value={st.about || ''} onChangeText={(v) => update({ about: v })} placeholder="School, work or a short note" placeholderTextColor="#999" maxLength={120} multiline style={[field, { minHeight: 60, textAlignVertical: 'top' }]} />
        <Text style={{ fontSize: 12, color: '#7A8580' }}>Saved on this phone.</Text>
      </Card>
      <Card title="EMAIL">
        <Text style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>{user.email}</Text>
        {pass ? (
          <>
            <TextInput value={email} onChangeText={setEmail} placeholder="New email" placeholderTextColor="#999" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} style={field} />
            <TextInput value={cur} onChangeText={setCur} placeholder="Current password" placeholderTextColor="#999" secureTextEntry autoCapitalize="none" style={field} />
            <Btn label="Change email" onPress={saveEmail} busy={busy === 'email'} />
            <Note m={m.email} />
          </>
        ) : <Text style={{ fontSize: 13, color: '#7A8580' }}>This email comes from your Google account. Set a password below to use it for email sign-in too.</Text>}
      </Card>
      <Card title={pass ? 'CHANGE PASSWORD' : 'SET A PASSWORD'}>
        {pass && <TextInput value={cur} onChangeText={setCur} placeholder="Current password" placeholderTextColor="#999" secureTextEntry autoCapitalize="none" style={field} />}
        <TextInput value={pw} onChangeText={setPw} placeholder="New password" placeholderTextColor="#999" secureTextEntry autoCapitalize="none" style={field} />
        <TextInput value={pw2} onChangeText={setPw2} placeholder="Repeat new password" placeholderTextColor="#999" secureTextEntry autoCapitalize="none" style={field} />
        <Btn label={pass ? 'Change password' : 'Set password'} onPress={savePw} busy={busy === 'pw'} />
        <Note m={m.pw} />
      </Card>
    </Page>
  );
}
