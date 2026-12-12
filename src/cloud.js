import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export const CLOUD_KEYS = ['title', 'hideStrip', 'classes', 'tasks', 'lead', 'remind', 'snooze', 'alarmMode', 'timeMode', 'notifyEnd', 'showNextTask', 'classStyle', 'taskStyle', 'widgetTheme', 'widgetContent', 'habits', 'ticks', 'learnMode', 'doneAct', 'plan', 'lessons', 'learnIntro', 'cheer', 'received'];

export async function cloudSave(st) {
  const u = auth && auth.currentUser;
  if (!u || !db) throw new Error('signin');
  const data = {};
  CLOUD_KEYS.forEach((k) => { if (k in st) data[k] = st[k]; });
  const json = JSON.stringify(data);
  if (json.length > 700000) throw new Error('big');
  await setDoc(doc(db, 'backups', u.uid), { json, updatedAt: serverTimestamp() });
}

export async function cloudLoad() {
  const u = auth && auth.currentUser;
  if (!u || !db) throw new Error('signin');
  const snap = await getDoc(doc(db, 'backups', u.uid));
  if (!snap.exists()) throw new Error('none');
  const d = JSON.parse(snap.data().json);
  if (!d || !Array.isArray(d.classes) || !Array.isArray(d.tasks)) throw new Error('bad');
  return d;
}
