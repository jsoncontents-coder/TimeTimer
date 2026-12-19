import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, Share, Modal, TextInput, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, G } from '../ui';
import { HelpCards } from './Help';
import Lessons from '../Lessons';
import PrivacyRow from '../Privacy';
import AccountRows from '../AccountRows';
import Templates from './Templates';
import Learning from './Learning';
import Avatar from '../Avatar';
import Page from './Page';
import policy from '../policy.json';
import { useAuth } from '../auth';
import { askUpgrade, Crown } from '../plus';
import { cloudSave, cloudLoad, CLOUD_KEYS } from '../cloud';
import { exportPdf } from '../exportPdf';

const KEYS = ['title', 'hideStrip', 'classes', 'tasks', 'lead', 'remind', 'snooze', 'alarmMode', 'timeMode', 'notifyEnd', 'showNextTask', 'classStyle', 'taskStyle', 'widgetTheme', 'widgetContent', 'habits', 'ticks', 'learnMode', 'doneAct', 'plan', 'lessons', 'learnIntro', 'cheer'];

const Label = ({ t }) => <Text style={{ fontSize: 13, color: '#777', marginTop: 10, marginBottom: 8 }}>{t}</Text>;
const Row = ({ icon, iconNode, title, sub, onPress, crown }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
    {iconNode || <Ionicons name={icon} size={24} color={G} />}
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{title}</Text>
        {crown ? <Crown /> : null}
      </View>
      <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{sub}</Text>
    </View>
    <Ionicons name="chevron-forward" size={22} color="#999" />
  </Pressable>
);

export default function More({ st, update, goTime }) {
  const { user, configured } = useAuth();
  const [page, setPage] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [raw, setRaw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const close = () => setPage(null);

  const backup = () => {
    const data = {};
    KEYS.forEach((k) => { if (k in st) data[k] = st[k]; });
    Share.share({ title: 'TimerScheduler backup', message: JSON.stringify({ app: 'TimerScheduler', v: 1, data }) }).catch(() => {});
  };
  const restore = () => {
    try {
      const t = raw.trim();
      const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
      const d = j.data;
      if ((j.app !== 'TimeTimer' && j.app !== 'TimerScheduler') || !d || !Array.isArray(d.classes) || !Array.isArray(d.tasks)) throw new Error('bad');
      Alert.alert('Restore backup?', `This replaces your current data with ${d.classes.length} activities and ${d.tasks.length} tasks.`, [
        { text: 'Restore', style: 'destructive', onPress: () => {
          const p = {};
          KEYS.forEach((k) => { if (k in d) p[k] = d[k]; });
          update(p);
          setRestoring(false); setRaw(''); setErr('');
          goTime();
        } },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } catch {
      setErr('That is not a valid TimerScheduler backup. Copy the whole backup text and paste it here.');
    }
  };

  const plusOnly = (what) => {
    if (!st.plus) { askUpgrade('feature', what); return false; }
    return true;
  };
  const needAccount = () => {
    if (!configured || !user) { Alert.alert('Sign in first', 'This needs an account. Open Account and sharing in More and sign in.'); return false; }
    return true;
  };
  const cloudBackup = async () => {
    if (!plusOnly('Cloud backup') || !needAccount() || busy) return;
    setBusy(true);
    try { await cloudSave(st); Alert.alert('Backed up', 'Your plans are saved to your account.'); }
    catch (e) { Alert.alert('Could not back up', e && e.message === 'big' ? 'Your data is too large to back up.' : 'Check your internet and try again.'); }
    setBusy(false);
  };
  const cloudRestore = async () => {
    if (!plusOnly('Cloud backup') || !needAccount() || busy) return;
    setBusy(true);
    try {
      const d = await cloudLoad();
      Alert.alert('Restore from your account?', `This replaces your current data with ${d.classes.length} activities and ${d.tasks.length} tasks from your backup.`, [
        { text: 'Restore', style: 'destructive', onPress: () => {
          const p = {};
          CLOUD_KEYS.forEach((k) => { if (k in d) p[k] = d[k]; });
          update(p);
          goTime();
        } },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } catch (e) {
      Alert.alert('Could not restore', e && e.message === 'none' ? 'No backup found for this account yet.' : 'Check your internet and try again.');
    }
    setBusy(false);
  };
  const pdf = async () => {
    if (!plusOnly('Export as PDF') || busy) return;
    setBusy(true);
    try { await exportPdf(st); } catch (e) { Alert.alert('Could not export', 'Try again in a moment.'); }
    setBusy(false);
  };
  const mail = (subject) => Linking.openURL('mailto:' + policy.contact + '?subject=' + encodeURIComponent(subject)).catch(() => Alert.alert('No email app found', 'Write to ' + policy.contact));

  return (
    <View style={{ flex: 1, backgroundColor: '#EEE' }}>
      <Header title="More" />
      <ScrollView contentContainerStyle={{ padding: 12 }}>
        <Label t="BACKUP" />
        <Row icon="cloud-upload-outline" title="Back up my data" sub="Share it to WhatsApp, Gmail or Notes" onPress={backup} />
        <Row icon="cloud-download-outline" title="Restore from backup" sub="Paste a backup you saved" onPress={() => { setErr(''); setRestoring(true); }} />
        <Row icon="cloud-done-outline" title="Back up to my account" crown={!st.plus} sub="Keep a copy in your account" onPress={cloudBackup} />
        <Row icon="sync-outline" title="Restore from my account" crown={!st.plus} sub="Get your plans on a new phone" onPress={cloudRestore} />
        <Row icon="document-text-outline" title="Export week as PDF" crown={!st.plus} sub="Share a neat copy of your week" onPress={pdf} />
        <Label t="TEMPLATES" />
        <Row icon="albums-outline" title="Templates" sub={(st.received || []).length ? (st.received || []).length + ' received to add, plus starter plans' : 'Received, learned from you and starter plans'} onPress={() => setPage('templates')} />
        <Label t="ACCOUNT" />
        <Row iconNode={<Avatar size={32} />} title="Account and sharing" sub={user ? user.email : 'Sign in, share, join and Plus'} onPress={() => setPage('account')} />
        <Label t="LEARN" />
        <Row icon="school-outline" title="Learning mode" crown={!st.plus} sub={st.learnMode ? 'On. Reminders are paused' : 'Tick items yourself, with coaching and marks'} onPress={() => setPage('learning')} />
        <Row icon="school-outline" title="Learn time management" sub="Short lessons to plan better" onPress={() => setPage('learn')} />
        <Label t="HELP" />
        <Row icon="help-circle-outline" title="Help" sub="How to use TimerScheduler, support and privacy" onPress={() => setPage('help')} />
        <Text style={{ textAlign: 'center', color: '#AAA', fontSize: 12, marginTop: 16 }}>TimerScheduler</Text>
      </ScrollView>

      <Templates visible={page === 'templates'} onClose={close} st={st} update={update} goTime={goTime} />
      <Page visible={page === 'account'} title="Account and sharing" onClose={close}>
        <AccountRows st={st} update={update} goTime={goTime} />
      </Page>
      <Page visible={page === 'learning'} title="Learning mode" onClose={close}>
        <Learning st={st} update={update} />
      </Page>
      <Page visible={page === 'learn'} title="Learn time management" onClose={close}>
        <Lessons st={st} update={update} />
      </Page>
      <Page visible={page === 'help'} title="Help" onClose={close}>
        <HelpCards />
        <Label t="SUPPORT" />
        <Row icon="mail-outline" title="Contact support" sub="Questions or problems" onPress={() => mail('TimerScheduler support')} />
        <Row icon="flash-outline" title="Priority support" crown={!st.plus} sub="Faster replies for Plus members" onPress={() => (st.plus ? mail('[Plus] TimerScheduler priority support') : askUpgrade('feature', 'Priority support'))} />
        <PrivacyRow />
      </Page>

      <Modal visible={restoring} animationType="slide" onRequestClose={() => setRestoring(false)}>
        <View style={{ flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 50 }}>
          <Text style={{ fontSize: 22, fontWeight: '600', marginBottom: 8 }}>Restore backup</Text>
          <Text style={{ color: '#777', marginBottom: 12 }}>Paste the full backup text you saved.</Text>
          <TextInput multiline value={raw} onChangeText={(v) => { setRaw(v); setErr(''); }} placeholder="Paste backup here" placeholderTextColor="#999"
            style={{ flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 10, textAlignVertical: 'top', color: '#222' }} />
          {!!err && <Text style={{ color: '#D33', marginTop: 10 }}>{err}</Text>}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Pressable onPress={() => setRestoring(false)} style={{ flex: 1, alignItems: 'center', padding: 14, borderRadius: 12, backgroundColor: '#E5E5E5' }}><Text>Cancel</Text></Pressable>
            <Pressable onPress={restore} style={{ flex: 1, alignItems: 'center', padding: 14, borderRadius: 12, backgroundColor: G }}><Text style={{ color: '#fff', fontWeight: '600' }}>Restore</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
