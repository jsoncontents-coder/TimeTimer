import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAuth } from './auth';
import { polarReady, polarCheckout, polarPortal } from './polar';
import { T } from './theme';

const G = '#00C16E';
const MUTED = '#7A8580';
const RED = '#D33';

export default function PolarSection({ st, plan, solo }) {
  const { user, configured } = useAuth();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  if (!polarReady() || !configured || !user) return null;

  const run = async (key, fn) => {
    setBusy(key);
    setMsg('');
    setErr('');
    try {
      await fn();
      setMsg('Finish in your browser, then come back. Plus turns on by itself after payment (it can take a minute).');
    } catch (e) {
      setErr((e && e.message) || 'Could not open checkout. Try again.');
    } finally {
      setBusy('');
    }
  };
  const Notes = () => (
    <>
      {!!err && <Text style={{ textAlign: 'center', color: RED, fontWeight: '600', marginTop: 10 }}>{err}</Text>}
      {!!msg && <Text style={{ textAlign: 'center', color: MUTED, marginTop: 10 }}>{msg}</Text>}
    </>
  );

  if (st.plusPolar) {
    return (
      <View style={{ marginTop: 14, alignItems: 'center' }}>
        <Pressable disabled={!!busy} onPress={() => run('portal', polarPortal)} style={{ padding: 15, borderRadius: 14, borderWidth: 1.5, borderColor: T.g, paddingHorizontal: 28 }}>
          {busy === 'portal' ? <ActivityIndicator color={T.g} /> : <Text style={{ color: T.g, fontWeight: '700', fontSize: 16 }}>Manage subscription</Text>}
        </Pressable>
        <Notes />
      </View>
    );
  }
  if (st.plus) return null;

  return (
    <View style={{ marginTop: 10 }}>
      <Pressable disabled={!!busy} onPress={() => run('pay', () => polarCheckout(plan))}
        style={{ padding: 16, borderRadius: 16, alignItems: 'center', backgroundColor: solo ? T.g : '#fff', borderWidth: solo ? 0 : 2, borderColor: T.g }}>
        {busy === 'pay' ? <ActivityIndicator color={solo ? '#fff' : T.g} /> : <Text style={{ color: solo ? '#fff' : T.g, fontWeight: '800', fontSize: 17 }}>{solo ? 'Subscribe' : 'Pay by card online'}</Text>}
      </Pressable>
      <Notes />
      <Text style={{ fontSize: 12, color: MUTED, lineHeight: 18, textAlign: 'center', marginTop: 10 }}>
        Secure card checkout opens in your browser. The subscription renews automatically until you cancel it. You can cancel any time from this screen.
      </Text>
    </View>
  );
}
