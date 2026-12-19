import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { AuthPanel } from './AuthScreen';
import { billingReady, buy, loadPackages, restore } from './billing';
import PolarSection from './PolarSection';
import { polarReady } from './polar';

const G = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';

// Only list features that really exist in this version. Add a line when you ship a new Plus feature.
export const PLUS_FEATURES = [
  ['infinite-outline', 'Unlimited activities and tasks', 'Free plans are limited to 15 activities and 15 tasks.'],
  ['share-social-outline', 'Share your timetable', 'Create a code and send the activities and tasks you choose. Joining is always free.'],
  ['color-palette-outline', 'Widget colors', 'Blue, purple, red and dark widget themes.'],
  ['school-outline', 'Learning mode', 'Reminders pause while you tick each item yourself, with coaching and a daily mark.'],
  ['cloud-upload-outline', 'Cloud backup', 'Save your plans to your account and restore them on any phone.'],
  ['document-text-outline', 'Export as PDF', 'Share a neat PDF of your week.'],
  ['headset-outline', 'Priority support', 'Your messages are answered first.'],
  ['stats-chart-outline', '30 days of results history', 'See your marks and average for the last 30 days, not just 7.'],
];

const label = (p) => (p.packageType === 'ANNUAL' ? 'Yearly' : p.packageType === 'MONTHLY' ? 'Monthly' : (p.product && p.product.title) || 'Plus');
const per = (p) => (p.packageType === 'ANNUAL' ? 'per year' : p.packageType === 'MONTHLY' ? 'per month' : '');

export function PlusModal({ visible, onClose, st }) {
  const { user, configured } = useAuth();
  const [pkgs, setPkgs] = useState([]);
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!visible || !user || !billingReady() || st.plus) return;
    setLoading(true);
    loadPackages()
      .then((p) => { setPkgs(p); setPick((cur) => cur || (p.find((x) => x.packageType === 'ANNUAL') || p[0] || null)); })
      .catch(() => setMsg('Could not load prices. Check your internet.'))
      .finally(() => setLoading(false));
  }, [visible, user && user.uid, st.plus]);

  const subscribe = async () => {
    if (!pick) return;
    setBusy(true);
    setMsg('');
    try {
      const ok = await buy(pick);
      setMsg(ok ? 'Welcome to Plus!' : 'Purchase finished. It can take a moment to activate.');
    } catch (e) {
      if (!e || !e.userCancelled) setMsg('The purchase did not go through. You were not charged.');
    }
    setBusy(false);
  };
  const doRestore = async () => {
    setBusy(true);
    setMsg('');
    try { setMsg((await restore()) ? 'Plus restored.' : 'No active subscription found for this account.'); } catch (e) { setMsg('Could not restore right now.'); }
    setBusy(false);
  };

  let body;
  if (!billingReady()) {
    body = polarReady()
      ? (!configured || !user ? <AuthPanel title="Create an account to subscribe" sub="Your subscription follows your account, so you can restore it on any phone." onDone={() => {}} /> : null)
      : <View style={{ margin: 16, backgroundColor: '#FFF3E0', borderRadius: 14, padding: 14 }}><Text style={{ color: '#8A5200', lineHeight: 20 }}>Purchases are not set up in this build yet.</Text></View>;
  } else if (!configured || !user) {
    body = <AuthPanel title="Create an account to subscribe" sub="Your subscription follows your account, so you can restore it on any phone." onDone={() => {}} />;
  } else if (st.plus) {
    body = (
      <View style={{ padding: 16, alignItems: 'center' }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: '#E6F9F0', alignItems: 'center', justifyContent: 'center', marginTop: 16 }}><Ionicons name="checkmark-circle" size={52} color={G} /></View>
        <Text style={{ fontSize: 24, fontWeight: '800', color: INK, marginTop: 14 }}>You have TimerScheduler Plus</Text>
        <Text style={{ fontSize: 15, color: MUTED, textAlign: 'center', marginTop: 8 }}>Thank you for supporting the app.</Text>
        <Pressable onPress={() => Linking.openURL('https://play.google.com/store/account/subscriptions')} style={{ marginTop: 22, padding: 15, borderRadius: 14, borderWidth: 1.5, borderColor: G, paddingHorizontal: 28 }}>
          <Text style={{ color: G, fontWeight: '700', fontSize: 16 }}>Manage or cancel subscription</Text>
        </Pressable>
      </View>
    );
  } else {
    body = (
      <View style={{ padding: 16 }}>
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: G, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="star" size={38} color="#fff" /></View>
          <Text style={{ fontSize: 26, fontWeight: '800', color: INK, marginTop: 12 }}>TimerScheduler Plus</Text>
          <Text style={{ fontSize: 15, color: MUTED, marginTop: 4 }}>Go further with your plans</Text>
        </View>
        <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 16, marginTop: 18 }}>
          {PLUS_FEATURES.map(([icon, t, d]) => (
            <View key={t} style={{ flexDirection: 'row', gap: 12, marginBottom: 10 }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#E6F9F0', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={22} color={G} /></View>
              <View style={{ flex: 1 }}><Text style={{ fontSize: 16, fontWeight: '700', color: INK }}>{t}</Text><Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>{d}</Text></View>
            </View>
          ))}
          <Text style={{ fontSize: 13, color: MUTED }}>More Plus features are added over time.</Text>
        </View>
        {loading ? <ActivityIndicator color={G} style={{ marginTop: 24 }} /> : (
          <View style={{ marginTop: 16 }}>
            {pkgs.map((p) => {
              const on = pick && pick.identifier === p.identifier;
              return (
                <Pressable key={p.identifier} onPress={() => setPick(p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, marginBottom: 10, backgroundColor: '#fff', borderWidth: 2, borderColor: on ? G : '#E8ECEA' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? G : '#C9D0CC', alignItems: 'center', justifyContent: 'center' }}>{on && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: G }} />}</View>
                  <View style={{ flex: 1 }}><Text style={{ fontSize: 17, fontWeight: '700', color: INK }}>{label(p)}</Text></View>
                  <View style={{ alignItems: 'flex-end' }}><Text style={{ fontSize: 18, fontWeight: '800', color: INK }}>{p.product.priceString}</Text><Text style={{ fontSize: 12, color: MUTED }}>{per(p)}</Text></View>
                </Pressable>
              );
            })}
            {pkgs.length === 0 && !msg && <Text style={{ textAlign: 'center', color: MUTED }}>No plans available right now.</Text>}
          </View>
        )}
        <Pressable disabled={busy || !pick} onPress={subscribe} style={{ marginTop: 6, padding: 16, borderRadius: 16, backgroundColor: pick ? G : '#B5BDB9', alignItems: 'center' }}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>{pick ? 'Subscribe for ' + pick.product.priceString + ' ' + per(pick) : 'Subscribe'}</Text>}
        </Pressable>
        <Pressable disabled={busy} onPress={doRestore} style={{ padding: 14, alignItems: 'center' }}><Text style={{ color: G, fontWeight: '700' }}>Restore purchase</Text></Pressable>
        <Text style={{ fontSize: 12, color: MUTED, lineHeight: 18, textAlign: 'center' }}>
          Payment is charged to your Google Play account. The subscription renews automatically each period until you cancel. You can cancel any time in Google Play, under Payments and subscriptions, then Subscriptions. Cards and other payment methods available in your country are offered at checkout.
        </Text>
      </View>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F2F4F3' }}>
        <View style={{ backgroundColor: G, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable hitSlop={10} onPress={onClose}><Ionicons name="close" size={26} color="#fff" /></Pressable>
          <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '700', marginRight: 26 }}>TimerScheduler Plus</Text>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
          {body}
          <PolarSection st={st} solo={!billingReady()} />
          {!!msg && <Text style={{ textAlign: 'center', color: msg.startsWith('Welcome') || msg.startsWith('Plus restored') || msg.startsWith('Purchase finished') ? '#0B7A55' : '#D33', marginHorizontal: 16, marginTop: 4 }}>{msg}</Text>}
        </ScrollView>
      </View>
    </Modal>
  );
}
