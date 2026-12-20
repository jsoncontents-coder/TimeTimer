import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { T } from '../theme';

const G = '#00C16E';
const CARDS = [
  ['calendar-outline', 'Add an activity', 'In the Timetable tab, tap + to add an activity with a start time, an optional end time, a repeat and optional steps.'],
  ['checkbox-outline', 'Add a task', 'In the Tasks tab, type a task. Tap "Set a reminder" to give it a date and time, and add steps if you like.'],
  ['notifications-outline', 'Reminders', 'Reminders can open a full-screen alarm with snooze, or arrive as a normal notification. Choose in Settings.'],
  ['school-outline', 'Learning mode', 'Turn it on in More. You get coaching tips while you plan, tick each item when you finish it, and see your mark for the day.'],
  ['cloud-upload-outline', 'Back up your data', 'In the More tab, tap Back up my data and send the text to yourself. Paste it into Restore to get everything back.'],
  ['apps-outline', 'Home screen widget', 'Long-press your home screen, open Widgets, and add "TimerScheduler next task". Resize it and pick its color in Settings.'],
];

export function HelpCards() {
  return (
    <>
      <Text style={{ fontSize: 13, color: '#777', marginTop: 10, marginBottom: 8 }}>HELP</Text>
      {CARDS.map(([icon, title, body]) => (
        <View key={title} style={{ flexDirection: 'row', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8, borderRadius: 12 }}>
          <Ionicons name={icon} size={24} color={T.g} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#222' }}>{title}</Text>
            <Text style={{ fontSize: 13, color: '#666', marginTop: 4, lineHeight: 19 }}>{body}</Text>
          </View>
        </View>
      ))}
    </>
  );
}
