import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { AuthPanel } from './AuthScreen';
import { billingReady, buy, loadPackages, restore } from './billing';
import PolarSection from './PolarSection';
import { polarReady } from './polar';
import { T } from './theme';

const G = '#00C16E';
const INK = '#1C2421';
const MUTED = '#7A8580';

export const PLUS_FEATURES = [
  ['infinite-outline', 'Unlimited activities and tasks', 'Free plans are limited to 15 of each.'],
  ['share-social-outline', 'Share your timetable', 'Choose what to send. Joining is always free.'],
  ['school-outline', 'Learning mode', 'Tick items yourself, with coaching and a daily mark.'],
  ['cloud-upload-outline', 'Cloud backup', 'Restore your plans on any phone.'],
  ['create-outline', 'Export and edit', 'Set your own colors, then save as PDF, Word or Excel.'],
  ['musical-notes-outline', 'Your own alarm sound', 'Pick a sound from your phone.'],
  ['color-palette-outline', 'Widget colors', 'Blue, purple, red and dark widgets.'],
  ['stats-chart-outline', '30 days of results', 'See your marks and average for a month.'],
  ['headset-outline', 'Priority support', 'Your messages are answered first.'],
  ['color-fill-outline', 'App colors (Yearly plan)', 'Change the whole app to blue, purple, red or dark.'],
  ['sparkles-outline', 'Animated widget frames (Yearly plan)', 'Eclipse, orbit and neon pulse glow around your widget.'],
];

const money = (value, currency) => {
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value); }
  catch (e) { return currency + ' ' + value.toFixed(2); }
};

export function PlusModal({ visible, onClose, st }) {
  const { user, configured } = useAuth();
  const [pkgs, setPkgs] = useState([]);
  const [plan, setPlan] = useState('yearly');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const hasPlay = billingReady();
  const hasPolar = polarReady();

  useEffect(() => {
    if (!visible || !user || !hasPlay || st.plus) return;
    setLoading(true);
    loadPackages()
      .then(setPkgs)
      .catch(() => setMsg('Could not load prices. Check your internet.'))
      .finally(() => setLoading(false));
  }, [visible, user && user.uid, st.plus]);

  const pkgOf = (key) => pkgs.find((p) => p.packageType === (key === 'yearly' ? 'ANNUAL' : 'MONTHLY'));
  const monthly = pkgOf('monthly');
  const yearly = pkgOf('yearly');
  let perMonth = '$1.33';
  let savings = 'Save $8.00';
  if (monthly && yearly && monthly.product.price && yearly.product.price) {
    const currency = yearly.product.currencyCode;
    perMonth = money(yearly.product.price / 12, currency);
    const difference = monthly.product.price * 12 - yearly.product.price;
    savings = difference > 0 ? 'Save ' + money(difference, currency) : '';
  }
  const cards = [
    { id: 'monthly', title: 'Monthly', price: monthly ? monthly.product.priceString : '$2.00', per: '/ month', note: 'Billed every month' },
    { id: 'yearly', title: 'Yearly', price: yearly ? yearly.product.priceString : '$16.00', per: '/ year', note: "That's " + perMonth + ' a month', badge: savings },
  ];
  const chosen = pkgOf(plan);

  const subscribe = async () => {
    if (!chosen || busy) return;
    setBusy(true);
    setMsg('');
    try {
      const ok = await buy(chosen);
      setMsg(ok ? 'Welcome to Plus!' : 'Purchase finished. It can take a moment to activate.');
    } catch (e) {
      if (!e || !e.userCancelled) setMsg('The purchase did not go through. You were not charged.');
    } finally {
      setBusy(false);
    }
  };
  const doRestore = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try { setMsg((await restore()) ? 'Plus restored.' : 'No active subscription found for this account.'); }
    catch (e) { setMsg('Could not restore right now.'); }
    finally { setBusy(false); }
  };

  const features = (
    <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 18, borderWidth: 1, borderColor: '#E8ECEA' }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: INK, marginBottom: 12 }}>What's included</Text>
      {PLUS_FEATURES.map(([icon, title, description]) => (
        <View key={title} style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
          <Ionicons name="checkmark-circle" size={22} color={T.g} style={{ marginTop: 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: INK }}>{title}</Text>
            <Text style={{ fontSize: 13, color: MUTED, marginTop: 1 }}>{description}</Text>
          </View>
          <Ionicons name={icon} size={20} color="#B5BDB9" />
        </View>
      ))}
      <Text style={{ fontSize: 12, color: MUTED }}>More Plus features are added over time.</Text>
    </View>
  );

  const planCards = (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontSize: 14, color: MUTED, marginBottom: 10 }}>Pick how you want to pay. Cancel any time from your account settings.</Text>
      {loading ? <ActivityIndicator color={T.g} style={{ marginVertical: 20 }} /> : cards.map((card) => {
        const selected = plan === card.id;
        return (
          <Pressable key={card.id} onPress={() => setPlan(card.id)} style={{ padding: 16, borderRadius: 16, marginBottom: 10, backgroundColor: selected ? T.light : '#fff', borderWidth: 2, borderColor: selected ? T.g : '#E8ECEA' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: INK }}>{card.title}</Text>
              {!!card.badge && <View style={{ backgroundColor: T.g, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{card.badge}</Text></View>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
              <Text style={{ fontSize: 28, fontWeight: '800', color: INK }}>{card.price}</Text>
              <Text style={{ fontSize: 14, color: MUTED, marginLeft: 4 }}>{card.per}</Text>
            </View>
            <Text style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>{card.note}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  let pay;
  if (!hasPlay && !hasPolar) {
    pay = <View style={{ marginTop: 18, backgroundColor: '#FFF3E0', borderRadius: 14, padding: 14 }}><Text style={{ color: '#8A5200', lineHeight: 20 }}>Purchases are not set up in this build yet.</Text></View>;
  } else if (!configured || !user) {
    pay = <View style={{ marginTop: 8 }}><AuthPanel title="Create an account to subscribe" sub="Your subscription follows your account, so you can restore it on any phone." onDone={() => {}} /></View>;
  } else if (st.plus) {
    pay = (
      <View style={{ alignItems: 'center', marginTop: 18 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: T.light, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="checkmark-circle" size={52} color={T.g} /></View>
        <Text style={{ fontSize: 22, fontWeight: '800', color: INK, marginTop: 14 }}>You have TimerScheduler Plus</Text>
        <Text style={{ fontSize: 15, color: MUTED, textAlign: 'center', marginTop: 6 }}>Thank you for supporting the app.</Text>
        {!st.plusPolar && hasPlay && (
          <Pressable onPress={() => Linking.openURL('https://play.google.com/store/account/subscriptions')} style={{ marginTop: 18, padding: 15, borderRadius: 14, borderWidth: 1.5, borderColor: T.g, paddingHorizontal: 28 }}>
            <Text style={{ color: T.g, fontWeight: '700', fontSize: 16 }}>Manage or cancel subscription</Text>
          </Pressable>
        )}
        <PolarSection st={st} plan={plan} solo={!hasPlay} />
      </View>
    );
  } else {
    pay = (
      <View>
        {planCards}
        {hasPlay && (
          <>
            <Pressable disabled={busy || !chosen} onPress={subscribe} style={{ padding: 16, borderRadius: 16, backgroundColor: chosen ? T.g : '#B5BDB9', alignItems: 'center' }}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>{chosen ? 'Subscribe with Google Play' : 'Plans not available yet'}</Text>}
            </Pressable>
            <Pressable disabled={busy} onPress={doRestore} style={{ padding: 14, alignItems: 'center' }}><Text style={{ color: T.g, fontWeight: '700' }}>Restore purchase</Text></Pressable>
            <Text style={{ fontSize: 12, color: MUTED, lineHeight: 18, textAlign: 'center' }}>
              Payment is charged to your Google Play account. The subscription renews automatically each period until you cancel it in Google Play, under Payments and subscriptions.
            </Text>
          </>
        )}
        <PolarSection st={st} plan={plan} solo={!hasPlay} />
      </View>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F2F4F3' }}>
        <View style={{ backgroundColor: T.g, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable hitSlop={10} onPress={onClose}><Ionicons name="close" size={26} color="#fff" /></Pressable>
          <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '700', marginRight: 26 }}>TimerScheduler Plus</Text>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Image source={require('../assets/app-logo.png')} style={{ width: 64, height: 64, borderRadius: 18 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 24, fontWeight: '800', color: INK }}>Go Plus</Text>
              <Text style={{ fontSize: 14, color: MUTED, marginTop: 2 }}>Plan your day with no limits. Share timetables, learn with coaching and keep your plans safe.</Text>
            </View>
          </View>
          {features}
          {pay}
          {!!msg && <Text style={{ textAlign: 'center', color: msg.startsWith('Welcome') || msg.startsWith('Plus restored') || msg.startsWith('Purchase finished') ? T.dark : '#D33', marginTop: 12 }}>{msg}</Text>}
        </ScrollView>
      </View>
    </Modal>
  );
}
