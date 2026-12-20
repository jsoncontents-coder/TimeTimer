// Cloud backup (Plus): a private copy of your plans in your own account. You choose which parts.
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export const GROUPS = [
  { id: 'classes', label: 'Activities (timetable)', keys: ['classes', 'title', 'hideStrip'] },
  { id: 'tasks', label: 'Tasks', keys: ['tasks'] },
  { id: 'settings', label: 'Reminder, display and widget settings', keys: ['lead', 'remind', 'snooze', 'alarmMode', 'timeMode', 'notifyEnd', 'showNextTask', 'classStyle', 'taskStyle', 'widgetTheme', 'widgetContent', 'widgetFx', 'appTheme'] },
  { id: 'learning', label: 'Learning mode data', keys: ['learnMode', 'plan', 'lessons', 'learnIntro', 'cheer', 'doneAct', 'ticks', 'learnerName'] },
  { id: 'templates', label: 'Learned and received items', keys: ['habits', 'received'] },
];
export const CLOUD_KEYS = GROUPS.flatMap((g) => g.keys);

export const cloudWhy = (e) => {
  const c = e && (e.code || e.message);
  if (c === 'big') return 'Your data is too large to back up.';
  if (c === 'none') return 'No backup found for this account yet.';
  if (c === 'permission-denied') return 'Cloud backup is not available right now. Please try again later. (permission-denied)';
  if (c === 'unavailable' || c === 'deadline-exceeded') return 'No connection. Check your internet and try again.';
  return 'Something went wrong. Please try again. (' + String(c || 'unknown') + ')';
};

const user = () => {
  const u = auth && auth.currentUser;
  if (!u || !db) throw new Error('signin');
  return u;
};
const read = async (u) => {
  const snap = await getDoc(doc(db, 'backups', u.uid));
  return snap.exists() ? JSON.parse(snap.data().json) : null;
};

export async function cloudSave(st, ids) {
  const u = user();
  const data = (await read(u).catch(() => null)) || {};
  GROUPS.filter((g) => ids.includes(g.id)).forEach((g) => g.keys.forEach((k) => { if (k in st) data[k] = st[k]; }));
  const json = JSON.stringify(data);
  if (json.length > 700000) throw new Error('big');
  await setDoc(doc(db, 'backups', u.uid), { json, updatedAt: serverTimestamp() });
}

export async function cloudLoad() {
  const d = await read(user());
  if (!d) throw new Error('none');
  return d;
}

export const patchFor = (d, ids) => {
  const p = {};
  GROUPS.filter((g) => ids.includes(g.id)).forEach((g) => g.keys.forEach((k) => { if (k in d) p[k] = d[k]; }));
  return p;
};
