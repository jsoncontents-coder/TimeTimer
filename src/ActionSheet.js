import { Modal, View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ActionSheet({ visible, title, actions, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable onPress={() => {}} style={{ backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 24 }}>
          <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: '#222', padding: 18, paddingBottom: 8 }}>{title}</Text>
          {actions.map((a) => (
            <Pressable key={a.label} onPress={() => { onClose(); a.onPress(); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 18 }}>
              <Ionicons name={a.icon} size={22} color={a.danger ? '#D33' : '#444'} />
              <Text style={{ fontSize: 16, color: a.danger ? '#D33' : '#222' }}>{a.label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={onClose} style={{ alignItems: 'center', padding: 14 }}>
            <Text style={{ fontSize: 16, color: '#777' }}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
