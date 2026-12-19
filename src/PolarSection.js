import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAuth } from './auth';
import { polarReady, polarCheckout, polarPortal } from './polar';

const G = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';
const RED = '#D33';

const PLANS = [
  { id: 'monthly', title: 'Monthly', price: '$2', per: 'per month' },
  { id: 'yearly', title: 'Yearly', price: '$16', per: 'per year' },
];

export default function PolarSection({ st, solo }) {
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
      setMsg('Finish in your browser, then come back. Plus turns on by itself after payment (can take a minute).');
    } catch (e) {
      setErr((e && e.message) || 'Could not open checkout. Try again.');
    }
    setBusy('');
  };
  const Notes = () => (
    <>
      {!!err && <Text style={{ textAlign: 'center', color: RED, fontWeight: '600', marginTop: 8, marginBottom: 6 }}>{err}</Text>}
      {!!msg && <Text style={{ textAlign: 'center', color: MUTED, marginTop: 8, marginBottom: 6 }}>{msg}</Text>}
    </>
  );

  if (st.plusPolar) {
    return (
      <View style={{ margin: 16, marginTop: 4, alignItems: 'center' }}>
        {solo && <Text style={{ fontSize: 22, fontWeight: '800', color: INK, marginBottom: 14 }}>You have TimerScheduler Plus</Text>}
        <Pressable disabled={!!busy} onPress={() => run('portal', polarPortal)} style={{ padding: 15, borderRadius: 14, borderWidth: 1.5, borderColor: G, paddingHorizontal: 28 }}>
          {busy === 'portal' ? <ActivityIndicator color={G} /> : <Text style={{ color: G, fontWeight: '700', fontSize: 16 }}>Manage subscription</Text>}
        </Pressable>
        <Notes />
      </View>
    );
  }
  if (st.plus) return null;

  return (
    <View style={{ marginHorizontal: 16, marginTop: 4 }}>
      <Text style={{ textAlign: 'center', color: MUTED, fontWeight: '700', marginBottom: 10 }}>{solo ? 'Choose a plan' : 'Or pay by card online'}</Text>
      {PLANS.map((p) => (
        <Pressable key={p.id} disabled={!!busy} onPress={() => run(p.id, () => polarCheckout(p.id))}
          style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 10, backgroundColor: '#fff', borderWidth: 2, borderColor: '#E8ECEA' }}>
          <View style={{ flex: 1 }}><Text style={{ fontSize: 17, fontWeight: '700', color: INK }}>{p.title}</Text></View>
          {busy === p.id ? <ActivityIndicator color={G} /> : (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: INK }}>{p.price}</Text>
              <Text style={{ fontSize: 12, color: MUTED }}>{p.per}</Text>
            </View>
          )}
        </Pressable>
      ))}
      <Notes />
      <Text style={{ fontSize: 12, color: MUTED, lineHeight: 18, textAlign: 'center' }}>
        Secure card checkout opens in your browser. The subscription renews automatically until you cancel it. You can cancel any time from this screen.
      </Text>
    </View>
  );
}
