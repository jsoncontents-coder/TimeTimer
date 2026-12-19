import { Alert, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { G } from '../ui';
import { dayProgress, streakOf, ymd } from '../data';
import { askUpgrade, Crown } from '../plus';
import { useAuth } from '../auth';
import Avatar from '../Avatar';

const PURPLE = '#9C6ADE';
const Stat = ({ icon, color, value, label }) => (
  <View style={{ width: '48%', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 }}>
    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={22} color={color} />
    </View>
    <Text style={{ fontSize: 26, fontWeight: '800', color: '#1C2421', marginTop: 12 }}>{value}</Text>
    <Text style={{ fontSize: 14, color: '#7A8580', marginTop: 2 }}>{label}</Text>
  </View>
);

export default function Learning({ st, update }) {
  const { user } = useAuth();
  const today = ymd(new Date());
  const streak = streakOf(st, today);
  const p = dayProgress(st, today);
  const lessons = Object.values(st.lessons || {}).filter(Boolean).length;
  const daysDone = Object.values(st.plan || {}).filter((v) => v === 'done').length;
  const fallback = user ? (user.displayName || (user.email || '').split('@')[0]) : '';

  const toggle = (v) => {
    if (!st.plus) return askUpgrade('feature', 'Learning mode');
    if (!v) return update({ learnMode: false });
    Alert.alert('Turn on Learning mode?',
      'Reminders will be paused. TimerScheduler will not ring or alert you when an activity or task starts. You tick the checkbox yourself when you finish each one, and the app gives you coaching and a mark for the day. You can turn it off at any time.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Turn on', onPress: () => update({ learnMode: true }) }]);
  };
  return (
    <>
      <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: PURPLE + '1F', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="school-outline" size={26} color={PURPLE} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1C2421' }}>Learning mode</Text>
              {!st.plus && <Crown />}
            </View>
            <Text style={{ fontSize: 13, color: '#777', marginTop: 3 }}>{st.learnMode ? 'On. Reminders are paused.' : 'Off'}</Text>
          </View>
          <Switch value={!!st.learnMode} onValueChange={toggle} trackColor={{ false: '#D5DAD7', true: G }} thumbColor="#fff" />
        </View>
        <Text style={{ fontSize: 14, lineHeight: 22, color: '#4A5550', marginTop: 16 }}>
          In Learning mode the app does not remind you. You are in charge: tick each activity and task yourself when you finish it. TimerScheduler coaches you while you plan and gives you a mark for the day.
        </Text>
        {!st.plus && <Text style={{ fontSize: 13, lineHeight: 19, color: '#8A5200', marginTop: 12 }}>Learning mode is part of TimerScheduler Plus.</Text>}
      </View>

      {!!st.learnMode && (
        <>
          <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 16 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#7A8580', marginBottom: 14 }}>LEARNER</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Avatar size={64} />
              <View style={{ flex: 1 }}>
                <TextInput value={st.learnerName ?? fallback} onChangeText={(v) => update({ learnerName: v })} placeholder="Your name" placeholderTextColor="#999" maxLength={40}
                  style={{ fontSize: 20, fontWeight: '800', color: '#1C2421', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: '#E8ECEA' }} />
                <Text style={{ fontSize: 12, color: '#7A8580', marginTop: 6 }}>Your name for learning. It stays on this phone.</Text>
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <Stat icon="flame-outline" color="#F0A030" value={streak} label="Day streak" />
            <Stat icon="checkmark-done-outline" color={G} value={p.done + ' of ' + p.total} label="Done today" />
            <Stat icon="calendar-outline" color="#3B82F6" value={daysDone} label="Days completed" />
            <Stat icon="book-outline" color={PURPLE} value={lessons} label="Lessons read" />
          </View>
        </>
      )}
    </>
  );
}
