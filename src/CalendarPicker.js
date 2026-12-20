import { useEffect, useState } from 'react';
import { Modal, View, Text, Pressable, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ymd, parse } from './data';
import { T } from './theme';

const G = '#00C16E';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const pad = (n) => String(n).padStart(2, '0');

export function CalendarModal({ visible, value, onPick, onClose, minDate }) {
  const { width } = useWindowDimensions();
  const start = () => parse(value || ymd(new Date()));
  const [y, setY] = useState(start().getFullYear());
  const [m, setM] = useState(start().getMonth());
  const [mode, setMode] = useState('days');
  useEffect(() => {
    if (visible) { const d = start(); setY(d.getFullYear()); setM(d.getMonth()); setMode('days'); }
  }, [visible]);
  const W = Math.min(width - 24, 480);
  const cell = Math.floor((W - 24) / 7);
  const first = new Date(y, m, 1).getDay();
  const count = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= count; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const today = ymd(new Date());
  const step = (n) => { const d = new Date(y, m + n, 1); setY(d.getFullYear()); setM(d.getMonth()); };
  const nav = { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }} onPress={onClose}>
        <Pressable onPress={() => {}} style={{ width: W, backgroundColor: '#fff', borderRadius: 20, padding: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <Pressable hitSlop={8} style={nav} onPress={() => (mode === 'days' ? step(-1) : setY(y - 1))}>
              <Ionicons name="chevron-back" size={30} color="#222" />
            </Pressable>
            <Pressable onPress={() => setMode(mode === 'days' ? 'months' : 'days')} style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 22, fontWeight: '700', color: '#222' }}>{mode === 'days' ? MONTHS[m] + ' ' + y : String(y)}</Text>
              <Text style={{ fontSize: 12, color: T.g }}>{mode === 'days' ? 'Tap to change month or year' : 'Choose a month'}</Text>
            </Pressable>
            <Pressable hitSlop={8} style={nav} onPress={() => (mode === 'days' ? step(1) : setY(y + 1))}>
              <Ionicons name="chevron-forward" size={30} color="#222" />
            </Pressable>
          </View>
          {mode === 'months' ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {MONTHS.map((name, i) => {
                const sel = i === m;
                return (
                  <Pressable key={name} onPress={() => { setM(i); setMode('days'); }} style={{ width: '33.33%', padding: 4 }}>
                    <View style={{ height: 60, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? T.g : '#F0F0F0' }}>
                      <Text style={{ fontSize: 17, fontWeight: '600', color: sel ? '#fff' : '#222' }}>{name.slice(0, 3)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <>
              <View style={{ flexDirection: 'row' }}>
                {DOW.map((d, i) => (
                  <Text key={i} style={{ width: cell, textAlign: 'center', color: '#888', fontWeight: '600', marginBottom: 4 }}>{d}</Text>
                ))}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {cells.map((d, i) => {
                  if (!d) return <View key={i} style={{ width: cell, height: cell + 4 }} />;
                  const key = y + '-' + pad(m + 1) + '-' + pad(d);
                  const sel = key === value;
                  const isToday = key === today;
                  return (
                    <Pressable key={i} disabled={!!minDate && key < minDate} onPress={() => onPick(key)} style={{ width: cell, height: cell + 4, alignItems: 'center', justifyContent: 'center', opacity: minDate && key < minDate ? 0.3 : 1 }}>
                      <View style={{ width: cell - 6, height: cell - 6, borderRadius: (cell - 6) / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? T.g : 'transparent', borderWidth: isToday && !sel ? 2 : 0, borderColor: T.g }}>
                        <Text style={{ fontSize: 18, fontWeight: sel || isToday ? '700' : '400', color: sel ? '#fff' : '#222' }}>{d}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Pressable onPress={() => onPick(today)} style={{ flex: 1, alignItems: 'center', padding: 14, borderRadius: 12, backgroundColor: T.g }}>
              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Today</Text>
            </Pressable>
            <Pressable onPress={onClose} style={{ flex: 1, alignItems: 'center', padding: 14, borderRadius: 12, backgroundColor: '#E5E5E5' }}>
              <Text style={{ fontSize: 16, color: '#333' }}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function DateField({ label, value, onChange, minDate }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 13, color: '#777', marginBottom: 6 }}>{label}</Text>
      <Pressable onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, backgroundColor: '#fff' }}>
        <Ionicons name="calendar-outline" size={22} color={T.g} />
        <Text style={{ fontSize: 16, color: '#222', flex: 1 }}>{value ? parse(value).toDateString() : 'Pick a date'}</Text>
        <Ionicons name="chevron-down" size={20} color="#999" />
      </Pressable>
      <CalendarModal visible={open} value={value} onPick={(d) => { onChange(d); setOpen(false); }} onClose={() => setOpen(false)} minDate={minDate} />
    </View>
  );
}
