import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Crown, FREE_LIMIT, setUpgradeHandler } from './plus';
import { PlusModal } from './Paywall';
import { T } from './theme';

const G = '#00C16E';

export default function UpgradeHost({ st }) {
  const [note, setNote] = useState(null);
  const [plus, setPlus] = useState(false);
  useEffect(() => { setUpgradeHandler(setNote); return () => setUpgradeHandler(null); }, []);

  const limit = note && note.kind === 'limit';
  const yearly = note && note.kind === 'yearly';
  const title = limit ? 'Free limit reached' : yearly ? 'Yearly plan feature' : 'Plus feature';
  const text = note
    ? (note.prefix ? note.prefix + ' ' : '') + (limit
      ? 'You have reached the free limit of ' + FREE_LIMIT + ' ' + note.what + '. Upgrade to TimerScheduler Plus for unlimited activities and tasks.'
      : yearly ? note.what + ' is part of the Yearly plan. Choose the Yearly plan to unlock it.'
      : note.what + ' is a Plus feature. Upgrade to TimerScheduler Plus to unlock it.')
    : '';
  const upgrade = () => { setNote(null); setTimeout(() => setPlus(true), 250); };

  return (
    <>
      <Modal visible={!!note} transparent animationType="fade" onRequestClose={() => setNote(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }} onPress={() => setNote(null)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: '#fff', borderRadius: 20, padding: 22 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Crown size={26} />
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1C2421' }}>{title}</Text>
            </View>
            <Text style={{ fontSize: 15, lineHeight: 22, color: '#4A5550', marginTop: 12 }}>{text}</Text>
            <Pressable onPress={upgrade} style={{ marginTop: 20, padding: 14, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{yearly ? 'See the Yearly plan' : 'Upgrade to Plus'}</Text>
            </Pressable>
            <Pressable onPress={() => setNote(null)} style={{ padding: 14, alignItems: 'center' }}>
              <Text style={{ color: '#7A8580', fontWeight: '700', fontSize: 15 }}>Not now</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <PlusModal visible={plus} onClose={() => setPlus(false)} st={st} />
    </>
  );
}
