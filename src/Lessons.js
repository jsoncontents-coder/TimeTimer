import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { T } from './theme';

const G = '#00C16E';
const LESSONS = [
  { id: 'block', icon: 'grid-outline', color: '#00C16E', title: 'Time blocking', what: 'Give every important task its own slot on the clock instead of keeping a loose to-do list.', why: 'A task with a time has a place in your day, so you stop deciding what to do next and just start.', tryit: 'Pick one task for tomorrow and give it a start and end time in the Timetable.' },
  { id: 'focus', icon: 'timer-outline', color: '#3B82F6', title: 'The 25/5 focus rhythm', what: 'Work for 25 minutes, then rest for 5. After four rounds, take a longer break of 15 to 30 minutes.', why: 'Short sprints are easier to start, and regular breaks help you keep your focus all day.', tryit: 'Plan one 25 minute activity and a 5 minute break right after it.' },
  { id: 'buffer', icon: 'swap-horizontal-outline', color: '#F0A030', title: 'Buffers and breaks', what: 'Leave 5 to 10 minutes between activities, and plan meals and rest like any other activity.', why: 'Things always run a little late. A buffer stops one delay from breaking your whole day.', tryit: 'Move your next activity 10 minutes later than the one before it.' },
  { id: 'frog', icon: 'flash-outline', color: '#E5617A', title: 'Eat the frog', what: 'Do the hardest or most important task first, when your energy is highest.', why: 'Finishing the hard thing early takes the weight off the rest of your day.', tryit: 'Put the hardest task for tomorrow in your first free morning slot.' },
  { id: 'two', icon: 'checkmark-done-outline', color: '#9C6ADE', title: 'The 2-minute rule', what: 'If something takes under two minutes, do it right now instead of writing it down.', why: 'Tiny tasks pile up and become noise. Clearing them keeps your list for what matters.', tryit: 'Do one tiny task right now, such as a quick reply or tidying your desk.' },
  { id: 'top3', icon: 'trophy-outline', color: '#00C16E', title: 'Pick your top 3', what: 'Choose the three most important things for the day and protect them first.', why: 'Long lists make you feel behind. Three clear priorities are enough to make a day a win.', tryit: 'Choose three tasks for tomorrow and give each one a time.' },
  { id: 'steps', icon: 'list-outline', color: '#3B82F6', title: 'Break big into small steps', what: 'Split a large task into small, concrete steps you can finish in minutes.', why: 'Big tasks feel heavy. A tiny first step is easy to start, and starting is the hardest part.', tryit: 'Open any task and add three steps to it.' },
  { id: 'review', icon: 'moon-outline', color: '#F0A030', title: 'Review your day', what: 'Spend two minutes each evening looking at what you finished and what moves to tomorrow.', why: 'A quick review shows what works for you, so your plans get more realistic each week.', tryit: 'Tonight, check your plan progress and move anything unfinished to tomorrow.' },
];

const Block = ({ label, text }) => (
  <View style={{ marginBottom: 16 }}>
    <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#7A8580', marginBottom: 4 }}>{label}</Text>
    <Text style={{ fontSize: 16, lineHeight: 23, color: '#1C2421' }}>{text}</Text>
  </View>
);

export default function Lessons({ st, update }) {
  const [open, setOpen] = useState(null);
  const read = st.lessons || {};
  const count = LESSONS.filter((l) => read[l.id]).length;
  const L = LESSONS.find((l) => l.id === open);
  return (
    <>
      <Text style={{ fontSize: 13, color: '#777', marginTop: 10, marginBottom: 8 }}>LEARN TIME MANAGEMENT</Text>
      <View style={{ backgroundColor: '#fff', padding: 14, marginBottom: 8, borderRadius: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1C2421' }}>{count + ' of ' + LESSONS.length + ' lessons done'}</Text>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: '#E8ECEA', marginTop: 8 }}>
          <View style={{ width: (count / LESSONS.length) * 100 + '%', height: 8, borderRadius: 4, backgroundColor: T.g }} />
        </View>
        {!st.learnMode && <Text style={{ fontSize: 13, color: '#7A8580', marginTop: 8 }}>Turn on Learning mode (Plus) in More for coaching while you plan.</Text>}
      </View>
      {LESSONS.map((l) => (
        <Pressable key={l.id} onPress={() => setOpen(l.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, marginBottom: 8, borderRadius: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: l.color + '1F', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={l.icon} size={22} color={l.color} />
          </View>
          <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: '#1C2421' }}>{l.title}</Text>
          {read[l.id] ? <Ionicons name="checkmark-circle" size={22} color={T.g} /> : <Ionicons name="chevron-forward" size={18} color="#B5BDB9" />}
        </Pressable>
      ))}
      <Modal visible={!!L} transparent animationType="slide" onRequestClose={() => setOpen(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }} onPress={() => setOpen(null)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 28, maxHeight: '88%' }}>
            {L && (
              <ScrollView>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: L.color + '1F', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={L.icon} size={28} color={L.color} />
                  </View>
                  <Text style={{ flex: 1, fontSize: 22, fontWeight: '800', color: '#1C2421' }}>{L.title}</Text>
                </View>
                <Block label="WHAT IT IS" text={L.what} />
                <Block label="WHY IT WORKS" text={L.why} />
                <Block label="TRY IT NOW" text={L.tryit} />
                <Pressable onPress={() => { update({ lessons: { ...read, [L.id]: true } }); setOpen(null); }} style={{ padding: 15, borderRadius: 14, backgroundColor: T.g, alignItems: 'center' }}>
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{read[L.id] ? 'Done' : 'Got it, mark as done'}</Text>
                </Pressable>
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
