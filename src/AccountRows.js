import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authApi, useAuth } from './auth';
import { AuthPanel } from './AuthScreen';
import { ShareModal, JoinModal } from './ShareScreen';
import { PlusModal } from './Paywall';
import { askUpgrade, Crown } from './plus';
import Avatar from './Avatar';
import ProfileEditor from './ProfileEditor';
import { T } from './theme';

const G = '#00C16E';

const Row = ({ icon, title, sub, onPress, danger, crown }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8 }}>
    <Ionicons name={icon} size={24} color={danger ? '#D33' : T.g} />
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: danger ? '#D33' : '#222' }}>{title}</Text>
        {crown ? <Crown /> : null}
      </View>
      {!!sub && <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{sub}</Text>}
    </View>
    <Ionicons name="chevron-forward" size={22} color="#999" />
  </Pressable>
);

export default function AccountRows({ st, update, goTime }) {
  const [prof, setProf] = useState(false);
  const { user, configured } = useAuth();
  const [m, setM] = useState(null);
  const close = () => setM(null);

  const out = () => Alert.alert('Sign out?', 'You can sign back in at any time.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', onPress: () => authApi.signOut().catch(() => {}) },
  ]);

  return (
    <>
      <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 14 }}>
        <Avatar size={96} editable onPress={user ? () => setProf(true) : undefined} />
        <Pressable disabled={!user} onPress={() => setProf(true)} style={{ alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#1C2421' }}>{user ? (user.displayName || user.email) : 'Your profile'}</Text>
            {!!user && <Ionicons name="create-outline" size={17} color={T.g} />}
          </View>
          <Text style={{ fontSize: 12, color: T.g, marginTop: 2, fontWeight: '600' }}>{user ? 'Edit profile' : 'Sign in to edit your profile'}</Text>
        </Pressable>
      </View>
      <Text style={{ fontSize: 13, color: '#777', marginTop: 10, marginBottom: 8 }}>ACCOUNT AND SHARING</Text>
      {!user && <Row icon="log-in-outline" title="Sign in or create an account" sub="Needed to share timetables and to subscribe" onPress={() => setM('auth')} />}
      <Row icon="share-social-outline" title="Share my timetable" crown={!st.plus} sub={st.shareCode ? 'Code: ' + st.shareCode : 'Send your timetable to a friend'} onPress={() => (!st.plus && !st.shareCode ? askUpgrade('feature', 'Sharing your timetable') : setM('share'))} />
      <Row icon="enter-outline" title="Join a timetable" sub="Enter a code a friend sent you" onPress={() => setM('join')} />
      <Row icon="star-outline" title="TimerScheduler Plus" sub={st.plus ? 'Active' : 'Unlock more features'} onPress={() => setM('plus')} />
      {user && <Row icon="log-out-outline" title="Sign out" onPress={out} />}

      <Modal visible={m === 'auth'} animationType="slide" onRequestClose={close}>
        <View style={{ flex: 1, backgroundColor: '#fff' }}>
          <Pressable onPress={close} hitSlop={10} style={{ position: 'absolute', top: 44, right: 18, zIndex: 5 }}><Ionicons name="close-circle" size={32} color="#B5BDB9" /></Pressable>
          <ScrollView keyboardShouldPersistTaps="handled">
            <AuthPanel title="Welcome" sub="Sign in to share timetables and keep your subscription with you." onDone={close} onSkip={close} />
          </ScrollView>
        </View>
      </Modal>
      <ShareModal visible={m === 'share'} onClose={close} st={st} update={update} />
      <JoinModal visible={m === 'join'} onClose={close} st={st} update={update} goTime={goTime} />
      <PlusModal visible={m === 'plus'} onClose={close} st={st} />
      <ProfileEditor visible={prof} onClose={() => setProf(false)} st={st} update={update} />
    </>
  );
}
