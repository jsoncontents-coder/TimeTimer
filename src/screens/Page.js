import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { G } from '../ui';
import { T } from '../theme';

export default function Page({ visible, title, onClose, children }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#EEE' }}>
        <View style={{ backgroundColor: T.g, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable hitSlop={10} onPress={onClose}><Ionicons name="arrow-back" size={26} color="#fff" /></Pressable>
          <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 22, fontWeight: '600', marginRight: 26 }}>{title}</Text>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}
