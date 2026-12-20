import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Page from './screens/Page';
import { G } from './ui';
import { cloudLoad, cloudSave, cloudWhy, GROUPS, patchFor } from './cloud';
import { T } from './theme';

const sub = (id, d) => {
  const n = (k) => ((d && d[k]) || []).length;
  if (id === 'classes') return n('classes') + ' activities';
  if (id === 'tasks') return n('tasks') + ' tasks';
  if (id === 'settings') return 'Reminders, display and widget';
  if (id === 'learning') return 'Marks, lessons and your learner name';
  return 'Items learned from you and received items';
};
const has = (id, d) => !!d && GROUPS.find((g) => g.id === id).keys.some((k) => k in d);

export default function BackupPicker({ visible, mode, st, update, goTime, onClose }) {
  const restoring = mode === 'restore';
  const [data, setData] = useState(null);
  const [on, setOn] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!visible) return;
    setMsg('');
    setData(null);
    if (!restoring) { setOn({ classes: true, tasks: true, settings: true, learning: true, templates: true }); return; }
    setBusy(true);
    cloudLoad().then((d) => { setData(d); const o = {}; GROUPS.forEach((g) => { o[g.id] = has(g.id, d); }); setOn(o); })
      .catch((e) => setMsg(cloudWhy(e))).finally(() => setBusy(false));
  }, [visible, mode]);

  const source = restoring ? data : st;
  const ids = GROUPS.filter((g) => on[g.id] && (!restoring || has(g.id, data))).map((g) => g.id);
  const flip = (id) => setOn((o) => ({ ...o, [id]: !o[id] }));

  const go = async () => {
    if (!ids.length) return setMsg('Tick at least one thing.');
    if (restoring) {
      return Alert.alert('Restore the ticked items?', 'They replace your current items. Groups you did not tick stay unchanged.', [
        { text: 'Restore', style: 'destructive', onPress: () => { update(patchFor(data, ids)); onClose(); if (ids.includes('classes') || ids.includes('tasks')) goTime(); Alert.alert('Restored', 'Your selection has been restored.'); } },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
    setBusy(true);
    setMsg('');
    try { await cloudSave(st, ids); onClose(); Alert.alert('Backed up', 'The ticked items are saved to your account.'); }
    catch (e) { setMsg(cloudWhy(e)); }
    finally { setBusy(false); }
  };

  return (
    <Page visible={visible} title={restoring ? 'Restore from account' : 'Back up to account'} onClose={onClose}>
      <Text style={{ fontSize: 14, color: '#555', marginBottom: 10 }}>{restoring ? 'Choose what to bring back.' : 'Choose what to save.'}</Text>
      {busy && !data && restoring ? <ActivityIndicator color={T.g} style={{ marginVertical: 20 }} /> : GROUPS.map((g) => {
        const avail = !restoring || has(g.id, data);
        return (
          <Pressable key={g.id} disabled={!avail} onPress={() => flip(g.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8, opacity: avail ? 1 : 0.45 }}>
            <Ionicons name={on[g.id] && avail ? 'checkbox' : 'square-outline'} size={26} color={on[g.id] && avail ? T.g : '#B5BDB9'} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{g.label}</Text>
              <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{avail ? sub(g.id, source) : 'Not in your backup'}</Text>
            </View>
          </Pressable>
        );
      })}
      {!!msg && <Text style={{ color: '#D33', marginTop: 8 }}>{msg}</Text>}
      {!(restoring && !data) && (
        <Pressable disabled={busy} onPress={go} style={{ marginTop: 14, padding: 15, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{restoring ? 'Restore selected' : 'Back up selected'}</Text>}
        </Pressable>
      )}
    </Page>
  );
}
