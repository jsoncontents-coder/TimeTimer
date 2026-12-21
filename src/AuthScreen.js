import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authApi, useAuth } from './auth';
import { T } from './theme';
import KeyboardScroll from './KeyboardScroll';

const G = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';
const field = { borderWidth: 1, borderColor: '#DDD', borderRadius: 12, padding: 13, fontSize: 16, color: INK, backgroundColor: '#fff', marginBottom: 10 };

export function AuthPanel({ title, sub, onDone, onSkip }) {
  const { configured } = useAuth();
  const [mode, setMode] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const run = async (fn) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      if (onDone) onDone();
    } catch (e) {
      if (!e || e.message !== 'cancelled') setMsg(authApi.nice(e));
    }
    setBusy(false);
  };
  const submit = () => {
    if (!email.trim() || !pw) return setMsg('Enter your email and password.');
    run(() => (mode === 'signup' ? authApi.signUp(email, pw, name) : authApi.signIn(email, pw)));
  };
  const forgot = async () => {
    if (!email.trim()) return setMsg('Type your email first.');
    try { await authApi.reset(email); setMsg('We sent a password reset link to your email.'); } catch (e) { setMsg(authApi.nice(e)); }
  };

  return (
    <View style={{ padding: 24, paddingTop: 36 }}>
      <View style={{ alignItems: 'center', marginBottom: 18 }}>
        <View style={{ width: 84, height: 84, borderRadius: 24, backgroundColor: T.g, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="stopwatch" size={46} color="#fff" />
        </View>
      </View>
      <Text style={{ fontSize: 26, fontWeight: '800', color: INK, textAlign: 'center' }}>{title}</Text>
      <Text style={{ fontSize: 15, color: MUTED, textAlign: 'center', marginTop: 8, marginBottom: 24, lineHeight: 22 }}>{sub}</Text>

      {!configured ? (
        <View style={{ backgroundColor: '#FFF3E0', borderRadius: 14, padding: 14, marginBottom: 14 }}>
          <Text style={{ color: '#8A5200', fontSize: 14, lineHeight: 20 }}>Accounts are not set up in this build yet. You can keep using TimerScheduler without one.</Text>
        </View>
      ) : (
        <>
          <Pressable disabled={busy} onPress={() => run(authApi.google)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 15, borderRadius: 14, borderWidth: 1.5, borderColor: '#DADCE0', backgroundColor: '#fff', marginBottom: 12 }}>
            <Ionicons name="logo-google" size={20} color="#DB4437" />
            <Text style={{ fontSize: 16, fontWeight: '700', color: INK }}>Continue with Google</Text>
          </Pressable>
          {!mode ? (
            <Pressable disabled={busy} onPress={() => setMode('signup')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 15, borderRadius: 14, backgroundColor: T.g, marginBottom: 12 }}>
              <Ionicons name="mail-outline" size={20} color="#fff" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>Continue with email</Text>
            </Pressable>
          ) : (
            <View style={{ marginTop: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', letterSpacing: 1, color: MUTED, marginBottom: 8 }}>{mode === 'signup' ? 'CREATE ACCOUNT' : 'LOG IN'}</Text>
              {mode === 'signup' && <TextInput style={field} placeholder="Your name (optional)" placeholderTextColor="#999" value={name} onChangeText={setName} />}
              <TextInput style={field} placeholder="Email" placeholderTextColor="#999" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} value={email} onChangeText={setEmail} />
              <TextInput style={field} placeholder="Password" placeholderTextColor="#999" secureTextEntry autoCapitalize="none" value={pw} onChangeText={setPw} />
              <Pressable disabled={busy} onPress={submit} style={{ padding: 15, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>{mode === 'signup' ? 'Create account' : 'Log in'}</Text>}
              </Pressable>
              {mode === 'login' && <Pressable onPress={forgot} style={{ padding: 12, alignItems: 'center' }}><Text style={{ color: T.g, fontWeight: '600' }}>Forgot password?</Text></Pressable>}
              <Pressable onPress={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setMsg(''); }} style={{ padding: 12, alignItems: 'center' }}>
                <Text style={{ color: MUTED }}>{mode === 'signup' ? 'Already have an account? ' : 'New here? '}<Text style={{ color: T.g, fontWeight: '700' }}>{mode === 'signup' ? 'Log in' : 'Create an account'}</Text></Text>
              </Pressable>
            </View>
          )}
        </>
      )}
      {!!msg && <Text style={{ color: msg.startsWith('We sent') ? T.dark : '#D33', textAlign: 'center', marginTop: 8, lineHeight: 20 }}>{msg}</Text>}
      {!!onSkip && (
        <Pressable onPress={onSkip} style={{ padding: 16, alignItems: 'center', marginTop: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: MUTED }}>Continue without an account</Text>
        </Pressable>
      )}
    </View>
  );
}

// Shown once, the first time the app opens. Skipping is always allowed.
export function AuthGate({ st, update, ready }) {
  const { user, ready: authReady, configured } = useAuth();
  const visible = configured && ready && authReady && !st.authSeen && !user;
  useEffect(() => {
    if (ready && authReady && !st.authSeen && (!configured || user)) update({ authSeen: true });
  }, [ready, authReady, configured, user]);
  const close = () => update({ authSeen: true });
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <KeyboardScroll active={visible}>
          <AuthPanel
            title="Welcome to TimerScheduler"
            sub="Create a free account to share timetables and keep your purchases safe. Or continue without one and use everything else."
            onDone={close}
            onSkip={close}
          />
        </KeyboardScroll>
      </View>
    </Modal>
  );
}
