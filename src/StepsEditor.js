import { useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { T } from './theme';

const G = '#00C16E';

export default function StepsEditor({ steps = [], onChange }) {
  const [text, setText] = useState('');
  const add = () => {
    const t = text.trim();
    if (!t) return;
    onChange([...steps, { id: String(Date.now()) + steps.length, text: t }]);
    setText('');
  };
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 13, color: '#777', marginBottom: 6 }}>Steps (optional)</Text>
      {steps.map((s, i) => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F6F6F6', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 6 }}>
          <Text style={{ width: 22, color: T.g, fontWeight: '700' }}>{i + 1}.</Text>
          <TextInput value={s.text} onChangeText={(v) => onChange(steps.map((x) => (x.id === s.id ? { ...x, text: v } : x)))}
            style={{ flex: 1, fontSize: 15, color: '#222', padding: 0 }} />
          <Pressable hitSlop={8} onPress={() => onChange(steps.filter((x) => x.id !== s.id))}>
            <Ionicons name="close-circle" size={22} color="#BBB" />
          </Pressable>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={add} onBlur={add} placeholder="e.g. Warm up for 5 minutes" placeholderTextColor="#999"
          style={{ flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, fontSize: 15, color: '#222', backgroundColor: '#fff' }} />
        <Pressable onPress={add} style={{ width: 46, borderRadius: 10, backgroundColor: T.g, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="add" size={26} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

export function StepList({ steps, done, onToggle }) {
  if (!steps || !steps.length) return null;
  return (
    <View style={{ marginTop: 8 }}>
      {steps.map((s) => {
        const d = done.includes(s.id);
        return (
          <Pressable key={s.id} onPress={() => onToggle(s.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
            <Ionicons name={d ? 'checkbox' : 'square-outline'} size={18} color={d ? T.g : '#999'} />
            <Text style={{ flex: 1, fontSize: 13, color: d ? '#999' : '#444', textDecorationLine: d ? 'line-through' : 'none' }}>{s.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
