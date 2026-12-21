import * as Notifications from 'expo-notifications';
import { requireNativeModule } from 'expo';
import { Platform } from 'react-native';
import { use24, fmt12 } from './timefmt';
import { classesFor, addDays, ymd, parse, taskOn, dayProgress } from './data';

const CH = 'reminders';
const Native = requireNativeModule('TimerAlarm');

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function setupAlarms() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CH, {
      name: 'Activity reminders', importance: Notifications.AndroidImportance.MAX, vibrationPattern: [0, 500, 250, 500], sound: 'default',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM, contentType: Notifications.AndroidAudioContentType.SONIFICATION },
    });
    await Notifications.setNotificationChannelAsync('soft_both', { name: 'Reminders (sound and vibration)', importance: Notifications.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 400, 200, 400] });
    await Notifications.setNotificationChannelAsync('soft_sound', { name: 'Reminders (sound)', importance: Notifications.AndroidImportance.HIGH, sound: 'default', enableVibrate: false });
    await Notifications.setNotificationChannelAsync('soft_vibrate', { name: 'Reminders (vibration)', importance: Notifications.AndroidImportance.HIGH, sound: null, vibrationPattern: [0, 400, 200, 400] });
    await Notifications.setNotificationChannelAsync('ended', { name: 'Activity ended', importance: Notifications.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 300, 200, 300] });
  }
  return (await Notifications.getPermissionsAsync()).granted;
}

export const testReminder = async (mode = 'both') => Native.test(mode);

const styleOf = (x, def) => (x.style === 'alarm' || x.style === 'notification' ? x.style : def === 'notification' ? 'notification' : 'alarm');

function updateWidget(st) {
  const now = Date.now();
  const today = ymd(new Date());
  const tasks = [];
  const acts = [];
  for (let i = 0; i < 31; i++) {
    const day = addDays(today, i);
    for (const t of st.tasks || []) {
      if (!taskOn(t, day)) continue;
      const [h, m] = t.due.time.split(':').map(Number);
      const d = parse(day);
      d.setHours(h, m, 0, 0);
      if (d.getTime() > now) tasks.push({ at: d.getTime(), title: t.text, kind: 'task' });
    }
    for (const c of classesFor(st, day)) {
      const [h, m] = c.start.split(':').map(Number);
      const d = parse(day);
      d.setHours(h, m, 0, 0);
      if (d.getTime() > now) acts.push({ at: d.getTime(), title: c.subject, kind: 'activity' });
    }
  }
  tasks.sort((x, y) => x.at - y.at);
  acts.sort((x, y) => x.at - y.at);
  const items = [...tasks.slice(0, 20), ...acts.slice(0, 20)].sort((x, y) => x.at - y.at);
  Native.setWidget(JSON.stringify({ enabled: st.showNextTask !== false, h24: use24(), theme: st.widgetTheme || 'green', content: st.widgetContent || 'task', fx: st.yearly && ['orbit', 'waves'].includes(st.widgetFx) ? st.widgetFx : 'none', items }));
}

const steps5 = (list) => (list || []).slice(0, 5).map((s, i) => (i + 1) + '. ' + s.text);

export async function scheduleAll(st) {
  try { updateWidget(st); } catch (e) {}
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (st.remind === false) { Native.setAlarms('[]'); return; }
  const items = [];
  const lead = st.lead ?? 10;
  const now = Date.now();
  const today = ymd(new Date());
  let n = 0;
  for (let i = 0; i < 14; i++) {
    const day = addDays(today, i);
    if (n < 400) {
      for (const c of classesFor(st, day)) {
        const [h, m] = c.start.split(':').map(Number);
        const start = parse(day);
        start.setHours(h, m, 0, 0);
        let at = new Date(start.getTime() - lead * 60000);
        let title = lead ? `${c.subject} in ${lead} min` : `${c.subject} starts now`;
        if (at.getTime() <= now) {
          if (start.getTime() <= now + 5000) continue;
          at = start;
          title = `${c.subject} starts now`;
        }
        const meta = [c.type, c.room, c.teacher].filter(Boolean).join(' \u00B7 ');
        items.push({
          id: items.length + 1, at: at.getTime(), color: c.color, style: styleOf(c, st.classStyle), snooze: st.snooze ?? 5,
          type: c.type || '', mode: st.alarmMode ?? 'both', title,
          kind: 'Activity', time: fmt12(c.start) + (c.noEnd ? '' : ' - ' + fmt12(c.end)),
          steps: JSON.stringify((c.steps || []).slice(0, 12).map((x) => x.text)),
          body: meta,
          full: [meta, ...steps5(c.steps)].filter(Boolean).join('\n'),
        });
        n++;
      }
    }
    for (const t of st.tasks || []) {
      if (!taskOn(t, day)) continue;
      const [h, m] = t.due.time.split(':').map(Number);
      const at = parse(day);
      at.setHours(h, m, 0, 0);
      if (at.getTime() <= now) continue;
      items.push({
        id: items.length + 1, at: at.getTime(), title: t.text, color: '#5B7CFA', style: styleOf(t, st.taskStyle), snooze: st.snooze ?? 5,
        type: 'Task', mode: st.alarmMode ?? 'both',
        kind: 'Task', time: fmt12(t.due.time) + (t.until ? ' - ' + fmt12(t.until) : ''),
        steps: JSON.stringify((t.steps || []).slice(0, 12).map((x) => x.text)),
        body: 'Task reminder',
        full: ['Task reminder', ...steps5(t.steps)].join('\n'),
      });
    }
  }
  // Learning mode: no start reminders. The learner reminds the app.
  const live = st.learnMode ? [] : items;
  const soft = live.filter((x) => x.style === 'notification');
  Native.setAlarms(JSON.stringify(live.filter((x) => x.style !== 'notification')));
  for (const x of soft) {
    await Notifications.scheduleNotificationAsync({
      content: { title: x.title, body: x.full || x.body, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(x.at), channelId: 'soft_' + (x.mode || 'both') },
    });
  }
  // Learning mode: encouragement when most of the plan is done
  if (st.learnMode) {
    const pr = dayProgress(st, today);
    if (pr.total > 0 && pr.done < pr.total && pr.done / pr.total >= 0.6) {
      let lastEnd = 0;
      for (const it of pr.items) {
        const [h, m] = (it.end || it.start).split(':').map(Number);
        lastEnd = Math.max(lastEnd, h * 60 + m);
      }
      const at = parse(today);
      at.setHours(0, lastEnd + 20, 0, 0);
      if (at.getTime() > now + 60000) {
        const left = pr.items.filter((x) => !x.done).slice(0, 2).map((x) => x.title).join(' and ');
        await Notifications.scheduleNotificationAsync({
          content: { title: 'You are almost there! \uD83D\uDCAA', body: pr.done + ' of ' + pr.total + ' done. Finish ' + left + ' to complete your plan today.', sound: 'default' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'ended' },
        });
      }
    }
  }
  // "Time is over" banners
  if (st.notifyEnd !== false && !st.learnMode) {
    let k = 0;
    for (let i = 0; i < 5; i++) {
      const day = addDays(today, i);
      for (const t of st.tasks || []) {
        if (!t.until || !taskOn(t, day)) continue;
        const [h, m] = t.until.split(':').map(Number);
        const end = parse(day);
        end.setHours(h, m, 0, 0);
        if (end.getTime() <= now + 5000) continue;
        await Notifications.scheduleNotificationAsync({
          content: { title: 'Time is over: ' + t.text, body: 'The time set for this task has ended.', sound: 'default' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: end, channelId: 'ended' },
        });
        k++;
      }
    }
    for (let i = 0; i < 5 && k < 80; i++) {
      const day = addDays(today, i);
      for (const c of classesFor(st, day)) {
        if (c.noEnd || c.end === c.start) continue;
        const [h, m] = c.end.split(':').map(Number);
        const end = parse(day);
        end.setHours(h, m, 0, 0);
        if (end.getTime() <= now + 5000) continue;
        await Notifications.scheduleNotificationAsync({
          content: { title: 'Time is over: ' + c.subject, body: 'The time set for this activity has ended.', sound: 'default' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: end, channelId: 'ended' },
        });
        k++;
      }
    }
  }
}
