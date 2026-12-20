import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import policy from './policy.json';
import { T } from './theme';

const G = '#00C16E';
const fill = (s) => s.replace(/\{dev\}/g, policy.developer).replace(/\{contact\}/g, policy.contact);

export default function PrivacyRow() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginTop: 8, marginBottom: 8, borderRadius: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: T.light, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="shield-checkmark-outline" size={22} color={T.g} />
        </View>
        <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: '#1C2421' }}>Privacy policy</Text>
        <Ionicons name="chevron-forward" size={18} color="#B5BDB9" />
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: '#F2F4F3' }}>
          <View style={{ backgroundColor: T.g, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
            <Pressable hitSlop={10} onPress={() => setOpen(false)}><Ionicons name="close" size={26} color="#fff" /></Pressable>
            <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '700', marginRight: 26 }}>Privacy policy</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#1C2421' }}>TimerScheduler Privacy Policy</Text>
            <Text style={{ fontSize: 13, color: '#7A8580', marginTop: 4, marginBottom: 8 }}>{'Effective ' + policy.date}</Text>
            {policy.sections.map((s, i) => (
              <View key={i} style={{ marginTop: 16 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1C2421', marginBottom: 6 }}>{(i + 1) + '. ' + s.h}</Text>
                {(s.p || []).map((t, j) => (
                  <Text key={'p' + j} style={{ fontSize: 15, lineHeight: 22, color: '#2F3A35', marginBottom: 6 }}>{fill(t)}</Text>
                ))}
                {(s.b || []).map((t, j) => (
                  <View key={'b' + j} style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
                    <Text style={{ fontSize: 15, color: T.g }}>{'\u2022'}</Text>
                    <Text style={{ flex: 1, fontSize: 15, lineHeight: 22, color: '#2F3A35' }}>{fill(t)}</Text>
                  </View>
                ))}
              </View>
            ))}
            <Pressable onPress={() => Linking.openURL('mailto:' + policy.contact)} style={{ marginTop: 24, padding: 14, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Email us</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
