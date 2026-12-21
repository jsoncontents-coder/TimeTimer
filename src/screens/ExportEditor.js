import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { G } from '../ui';
import { buildModel, COLORS, DEFAULT_STYLE, FORMATS, saveAs } from '../exportDoc';
import { T } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll, { useKeyboardHeight } from '../KeyboardScroll';

const WIDTHS = [118, 74, 74, 150, 150, 200];
const w = (i) => WIDTHS[i] || 130;

const Label = ({ t }) => <Text style={{ fontSize: 13, color: '#777', marginTop: 14, marginBottom: 8 }}>{t}</Text>;
const Swatches = ({ label, value, onPick }) => {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginBottom: 10 }}>
      <Pressable onPress={() => setOpen((current) => !current)} accessibilityRole="button" accessibilityLabel={open ? 'Hide ' + label + ' options' : 'Change ' + label}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: '#222' }}>{label}</Text>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: value, borderWidth: 1, borderColor: '#C9D0CC' }} />
          <Text style={{ marginLeft: 'auto', color: T.g, fontWeight: '600' }}>{open ? 'Hide ' + label.toLowerCase() : 'Change ' + label.toLowerCase()}</Text>
        </View>
      </Pressable>
      {open && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
          {COLORS.map((c) => (
            <Pressable key={c} onPress={() => onPick(c)} accessibilityRole="button" accessibilityLabel={label + ' ' + c}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: value === c ? 3 : 1, borderColor: value === c ? T.g : '#C9D0CC' }} />
          ))}
        </View>
      )}
    </View>
  );
};
const Segment = ({ label, value, onPick }) => (
  <View style={{ marginBottom: 10 }}>
    <Text style={{ fontSize: 14, fontWeight: '600', color: '#222', marginBottom: 6 }}>{label}</Text>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {[['S', 'Small'], ['M', 'Medium'], ['L', 'Large']].map(([k, t]) => (
        <Pressable key={k} onPress={() => onPick(k)} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10, backgroundColor: value === k ? T.g : '#EEF1EF' }}>
          <Text style={{ fontWeight: '700', color: value === k ? '#fff' : '#555' }}>{t}</Text>
        </Pressable>
      ))}
    </View>
  </View>
);
const field = { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, fontSize: 16, color: '#222', backgroundColor: '#fff' };

const Fab = ({ icon, side, bottom, on, onPress }) => (
  <Pressable disabled={!on} onPress={onPress} accessibilityLabel={side === 'left' ? 'Undo' : 'Redo'}
    style={{ position: 'absolute', [side]: 16, bottom, width: 50, height: 50, borderRadius: 25, backgroundColor: on ? T.g : '#C9D0CC', alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } }}>
    <Ionicons name={icon} size={26} color="#fff" />
  </Pressable>
);

export default function ExportEditor({ visible, onClose, st }) {
  const [doc, setDoc] = useState(null);
  const docRef = useRef(null);
  const hist = useRef({ past: [], future: [], at: 0 });
  const kb = useKeyboardHeight();
  const ins = useSafeAreaInsets();
  const [kind, setKind] = useState('pdf');
  const [busy, setBusy] = useState(false);
  const put = (d) => { docRef.current = d; setDoc(d); };
  useEffect(() => {
    if (visible) {
      hist.current = { past: [], future: [], at: 0 };
      put({ model: buildModel(st), style: DEFAULT_STYLE });
      setKind('pdf');
    }
  }, [visible]);
  if (!doc) return null;
  const { model, style } = doc;

  const commit = (fn) => {
    const d = docRef.current;
    const next = fn(d);
    const now = Date.now();
    if (now - hist.current.at > 700) {
      hist.current.past.push(d);
      if (hist.current.past.length > 60) hist.current.past.shift();
    }
    hist.current.at = now;
    hist.current.future = [];
    put(next);
  };
  const undo = () => {
    const p = hist.current.past.pop();
    if (!p) return;
    hist.current.future.push(docRef.current);
    hist.current.at = 0;
    put(p);
  };
  const redo = () => {
    const n = hist.current.future.pop();
    if (!n) return;
    hist.current.past.push(docRef.current);
    hist.current.at = 0;
    put(n);
  };
  const setM = (fn) => commit((d) => ({ ...d, model: fn(d.model) }));
  const setS = (k) => (v) => commit((d) => ({ ...d, style: { ...d.style, [k]: v } }));
  const setT = (ti, fn) => setM((m) => ({ ...m, tables: m.tables.map((t, i) => (i === ti ? fn(t) : t)) }));
  const cell = (ti, ri, ci, v) => setT(ti, (t) => ({ ...t, rows: t.rows.map((r, i) => (i === ri ? r.map((x, j) => (j === ci ? v : x)) : r)) }));
  const head = (ti, ci, v) => setT(ti, (t) => ({ ...t, head: t.head.map((x, j) => (j === ci ? v : x)) }));
  const addRow = (ti) => setT(ti, (t) => ({ ...t, rows: [...t.rows, t.head.map(() => '')] }));
  const delRow = (ti, ri) => setT(ti, (t) => ({ ...t, rows: t.rows.filter((_, i) => i !== ri) }));
  const addCol = (ti) => setT(ti, (t) => ({ ...t, head: [...t.head, 'New column'], rows: t.rows.map((r) => [...r, '']) }));
  const delCol = (ti) => setT(ti, (t) => (t.head.length <= 1 ? t : { ...t, head: t.head.slice(0, -1), rows: t.rows.map((r) => r.slice(0, -1)) }));
  const addTable = () => setM((m) => ({ ...m, tables: [...m.tables, { name: 'New table', head: ['Column 1', 'Column 2'], rows: [['', '']] }] }));
  const delTable = (ti) => setM((m) => ({ ...m, tables: m.tables.filter((_, i) => i !== ti) }));

  const save = async () => {
    setBusy(true);
    try { await saveAs(kind, model, style); } catch (e) { Alert.alert('Could not save', 'Try again in a moment.'); }
    finally { setBusy(false); }
  };
  const fabBottom = (kb > 0 ? kb : ins.bottom) + 16;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#EEE' }}>
        <View style={{ backgroundColor: T.g, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable hitSlop={10} onPress={onClose}><Ionicons name="arrow-back" size={26} color="#fff" /></Pressable>
          <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontSize: 22, fontWeight: '600', marginRight: 26 }}>Export</Text>
        </View>
        <KeyboardScroll active={visible} contentContainerStyle={{ padding: 12, paddingBottom: 90 }}>
          <Text style={{ fontSize: 13, color: '#777' }}>Edit anything below. Your timetable in the app is not changed. Use the round arrows to undo or redo.</Text>

          <Label t="TITLE" />
          <TextInput value={model.title} onChangeText={(v) => setM((m) => ({ ...m, title: v }))} style={field} />
          <TextInput value={model.subtitle} onChangeText={(v) => setM((m) => ({ ...m, subtitle: v }))} style={[field, { marginTop: 8 }]} />

          <Label t="COLORS AND LAYOUT" />
          <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14 }}>
            <Swatches label="Text color" value={style.textColor} onPick={setS('textColor')} />
            <Swatches label="Table header color" value={style.headColor} onPick={setS('headColor')} />
            <Swatches label="Table header text color" value={style.headText} onPick={setS('headText')} />
            <Swatches label="Table line color" value={style.borderColor} onPick={setS('borderColor')} />
            <Swatches label="Margin color" value={style.pageColor} onPick={setS('pageColor')} />
            <Segment label="Margin size" value={style.margin} onPick={setS('margin')} />
            <Segment label="Text size" value={style.font} onPick={setS('font')} />
            <Segment label="Line thickness" value={style.border} onPick={setS('border')} />
          </View>

          {model.tables.map((t, ti) => (
            <View key={ti}>
              <Label t={'TABLE ' + (ti + 1)} />
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <TextInput value={t.name} onChangeText={(v) => setT(ti, (x) => ({ ...x, name: v }))} style={[field, { flex: 1 }]} />
                <Pressable onPress={() => delTable(ti)} hitSlop={8}><Ionicons name="trash-outline" size={24} color="#D33" /></Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: '#999' }}>
                  <View style={{ flexDirection: 'row', backgroundColor: T.light }}>
                    {t.head.map((h, ci) => (
                      <TextInput key={ci} value={h} onChangeText={(v) => head(ti, ci, v)} style={{ width: w(ci), borderWidth: 0.5, borderColor: '#999', padding: 8, fontWeight: '700', color: '#222' }} />
                    ))}
                    <View style={{ width: 40 }} />
                  </View>
                  {t.rows.map((r, ri) => (
                    <View key={ri} style={{ flexDirection: 'row' }}>
                      {t.head.map((_, ci) => (
                        <TextInput key={ci} multiline value={r[ci] || ''} onChangeText={(v) => cell(ti, ri, ci, v)} style={{ width: w(ci), borderWidth: 0.5, borderColor: '#999', padding: 8, color: '#222', textAlignVertical: 'top' }} />
                      ))}
                      <Pressable onPress={() => delRow(ti, ri)} style={{ width: 40, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close-circle-outline" size={22} color="#D33" /></Pressable>
                    </View>
                  ))}
                </View>
              </ScrollView>
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                <Pressable onPress={() => addRow(ti)}><Text style={{ color: T.g, fontWeight: '700' }}>+ Row</Text></Pressable>
                <Pressable onPress={() => addCol(ti)}><Text style={{ color: T.g, fontWeight: '700' }}>+ Column</Text></Pressable>
                <Pressable onPress={() => delCol(ti)}><Text style={{ color: '#D33', fontWeight: '700' }}>- Column</Text></Pressable>
              </View>
            </View>
          ))}
          <Pressable onPress={addTable} style={{ marginTop: 14 }}><Text style={{ color: T.g, fontWeight: '700' }}>+ Add another table</Text></Pressable>

          <Label t="SAVE AS" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FORMATS.map((f) => (
              <Pressable key={f.id} onPress={() => setKind(f.id)} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: kind === f.id ? T.g : '#fff', borderWidth: 1, borderColor: kind === f.id ? T.g : '#C9D0CC' }}>
                <Text style={{ fontWeight: '700', color: kind === f.id ? '#fff' : '#444' }}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable disabled={busy} onPress={save} style={{ marginTop: 18, padding: 16, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>Save or share</Text>}
          </Pressable>
          <Text style={{ fontSize: 12, color: '#777', marginTop: 8, textAlign: 'center' }}>The share sheet lets you save to Files or Drive, or send by WhatsApp or email. The Word file opens in Word and Google Docs.</Text>
        </KeyboardScroll>
        <Fab icon="arrow-undo" side="left" bottom={fabBottom} on={hist.current.past.length > 0} onPress={undo} />
        <Fab icon="arrow-redo" side="right" bottom={fabBottom} on={hist.current.future.length > 0} onPress={redo} />
      </View>
    </Modal>
  );
}
