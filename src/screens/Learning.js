import { Alert, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { G } from '../ui';
import { streakOf, ymd } from '../data';
import { askUpgrade, Crown } from '../plus';

const PURPLE = '#9C6ADE';

// The content of the Learning mode page (shown inside a Page from More).
export default function Learning({ st, update }) {
  const streak = streakOf(st, ymd(new Date()));
  const toggle = (v) => {
    if (!st.plus) return askUpgrade('feature', 'Learning mode');
    if (!v) return update({ learnMode: false });
    Alert.alert('Turn on Learning mode?',
      'Reminders will be paused. TimerScheduler will not ring or alert you when an activity or task starts. You tick the checkbox yourself when you finish each one, and the app gives you coaching and a mark for the day. You can turn it off at any time.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Turn on', onPress: () => update({ learnMode: true }) }]);
  };
  return (
    <>
      <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: PURPLE + '1F', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="school-outline" size={24} color={PURPLE} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#1C2421' }}>Learning mode</Text>
              {!st.plus && <Crown />}
            </View>
            <Text style={{ fontSize: 13, color: '#777', marginTop: 2 }}>{st.learnMode ? 'On. Reminders are paused.' : 'Off'}</Text>
          </View>
          <Switch value={!!st.learnMode} onValueChange={toggle} trackColor={{ false: '#D5DAD7', true: G }} thumbColor="#fff" />
        </View>
        <Text style={{ fontSize: 14, lineHeight: 21, color: '#4A5550', marginTop: 14 }}>
          In Learning mode the app does not remind you. You are in charge: tick each activity and task yourself when you finish it. TimerScheduler coaches you while you plan and gives you a mark for the day.
        </Text>
        {!st.plus && <Text style={{ fontSize: 13, lineHeight: 19, color: '#8A5200', marginTop: 10 }}>Learning mode is part of TimerScheduler Plus.</Text>}
      </View>
      {!!st.learnMode && (
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Ionicons name="flame-outline" size={24} color="#F0A030" />
          <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: '#1C2421' }}>Current streak</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#1C2421' }}>{streak + (streak === 1 ? ' day' : ' days')}</Text>
        </View>
      )}
    </>
  );
}
