import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, G } from '../ui';
import { HelpCards } from './Help';
import Lessons from '../Lessons';
import PrivacyRow from '../Privacy';
import AccountRows from '../AccountRows';
import Templates from './Templates';
import Learning from './Learning';
import ExportEditor from './ExportEditor';
import Avatar from '../Avatar';
import Page from './Page';
import policy from '../policy.json';
import { useAuth } from '../auth';
import { askUpgrade, Crown } from '../plus';
import BackupPicker from '../BackupPicker';
import { T } from '../theme';
import AppName from '../AppName';

const Label = ({ t }) => <Text style={{ fontSize: 13, color: '#777', marginTop: 10, marginBottom: 8 }}>{t}</Text>;
const Row = ({ icon, iconNode, title, sub, onPress, crown }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
    {iconNode || <Ionicons name={icon} size={24} color={T.g} />}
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
  const [exporting, setExporting] = useState(false);
  const [picker, setPicker] = useState(null);
  const close = () => setPage(null);

  const plusOnly = (what) => {
    if (!st.plus) { askUpgrade('feature', what); return false; }
    return true;
  };
  const needAccount = () => {
    if (!configured || !user) { Alert.alert('Sign in first', 'This needs an account. Open Account and sharing at the top of More and sign in.'); return false; }
    return true;
  };
  const openPicker = (mode) => { if (plusOnly('Cloud backup') && needAccount()) setPicker(mode); };
  const openExport = () => { if (plusOnly('Export')) setExporting(true); };
  const mail = (subject) => Linking.openURL('mailto:' + policy.contact + '?subject=' + encodeURIComponent(subject)).catch(() => Alert.alert('No email app found', 'Write to ' + policy.contact));

  return (
    <View style={{ flex: 1, backgroundColor: '#EEE' }}>
      <Header title="More" />
      <ScrollView contentContainerStyle={{ padding: 12 }}>
        <Row iconNode={<Avatar size={36} />} title="Account and sharing" sub={user ? user.email : 'Sign in, share, join and Plus'} onPress={() => setPage('account')} />
        <Label t="BACKUP AND EXPORT" />
        <Row icon="cloud-done-outline" title="Back up to my account" crown={!st.plus} sub="Choose what to save" onPress={() => openPicker('backup')} />
        <Row icon="sync-outline" title="Restore from my account" crown={!st.plus} sub="Choose what to bring back" onPress={() => openPicker('restore')} />
        <Row icon="create-outline" title="Export" crown={!st.plus} sub="Edit, then save as PDF, Word or Excel" onPress={openExport} />
        <Label t="TEMPLATES" />
        <Row icon="albums-outline" title="Templates" sub={(st.received || []).length ? (st.received || []).length + ' received to add, plus starter plans' : 'Received, learned from you and starter plans'} onPress={() => setPage('templates')} />
        <Label t="LEARN" />
        <Row icon="school-outline" title="Learning mode" crown={!st.plus} sub={st.learnMode ? 'On. Reminders are paused' : 'Tick items yourself, with coaching and marks'} onPress={() => setPage('learning')} />
        <Row icon="bulb-outline" title="Learn time management" sub="Short lessons to plan better" onPress={() => setPage('learn')} />
        <Label t="HELP" />
        <Row icon="help-circle-outline" title="Help" sub="How to use TimerScheduler, support and privacy" onPress={() => setPage('help')} />
        <AppName style={{ textAlign: 'center', color: '#AAA', fontSize: 12, marginTop: 16 }} />
      </ScrollView>

      <Templates visible={page === 'templates'} onClose={close} st={st} update={update} goTime={goTime} />
      <BackupPicker visible={!!picker} mode={picker} st={st} update={update} goTime={goTime} onClose={() => setPicker(null)} />
      <ExportEditor visible={exporting} onClose={() => setExporting(false)} st={st} />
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
    </View>
  );
}
