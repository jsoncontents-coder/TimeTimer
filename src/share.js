import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { findClash } from './data';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = () => Array.from({ length: 8 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');

// Only what another person needs. No ids, no skipped dates, no personal settings.
const clean = (c) => ({
  subject: c.subject,
  type: c.type || '',
  room: c.room || '',
  teacher: c.teacher || '',
  start: c.start,
  end: c.end,
  noEnd: !!c.noEnd,
  repeat: c.repeat || 'once',
  color: c.color || '#00C16E',
  date: c.date,
  steps: (c.steps || []).map((s) => ({ text: s.text })),
});

const cleanTask = (t) => ({
  text: t.text,
  due: t.due ? { date: t.due.date, time: t.due.time } : null,
  until: t.until || '',
  repeat: t.repeat || 'once',
  steps: (t.steps || []).map((x) => ({ text: x.text })),
});

async function freeCode() {
  for (let i = 0; i < 6; i++) {
    const code = makeCode();
    const snap = await getDoc(doc(db, 'shares', code));
    if (!snap.exists()) return code;
  }
  throw new Error('no-code');
}

// Creates (or updates) the shared copy. Returns the code.
// sel = { classes: [...], tasks: [...] } is what the owner ticked. Without it, all activities are shared.
export async function publishTimetable(user, st, existingCode, sel) {
  const code = existingCode || (await freeCode());
  const classes = sel ? sel.classes : st.classes;
  const tasks = sel ? sel.tasks : [];
  const data = {
    ownerUid: user.uid,
    ownerName: user.displayName || (user.email || '').split('@')[0],
    title: st.title || 'My timetable',
    classes: classes.map(clean),
    tasks: tasks.map(cleanTask),
    updatedAt: serverTimestamp(),
  };
  if (existingCode) await setDoc(doc(db, 'shares', code), data, { merge: true });
  else await setDoc(doc(db, 'shares', code), { ...data, createdAt: serverTimestamp() });
  return code;
}

export const stopSharing = (code) => deleteDoc(doc(db, 'shares', code));

export async function fetchShared(raw) {
  const code = String(raw || '').trim().toUpperCase();
  if (code.length < 6) throw new Error('short');
  const snap = await getDoc(doc(db, 'shares', code));
  if (!snap.exists()) throw new Error('missing');
  return snap.data();
}

// Adds the shared activities to my timetable, skipping any whose time is already taken.
export function mergeShared(st, shared) {
  const list = [...st.classes];
  const base = Date.now();
  let added = 0;
  let skipped = 0;
  (shared.classes || []).forEach((c, i) => {
    const item = {
      ...c,
      id: String(base + i),
      style: 'default',
      skip: [],
      steps: (c.steps || []).map((s, j) => ({ id: base + '-' + i + '-' + j, text: s.text })),
    };
    if (findClash({ classes: list, tasks: st.tasks || [] }, item)) skipped += 1;
    else { list.push(item); added += 1; }
  });
  return { list, added, skipped };
}
