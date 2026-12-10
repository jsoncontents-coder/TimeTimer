import AsyncStorage from '@react-native-async-storage/async-storage';
const KEY = 'timetable_v1';
export const initial = { title: 'My day', hideStrip: false, classes: [], tasks: [] };
export const load = async () => {
  try { const r = await AsyncStorage.getItem(KEY); return r ? { ...initial, ...JSON.parse(r) } : initial; }
  catch { return initial; }
};
export const save = (s) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const utc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const diff = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
export const onDate = (c, s) => {
  if ((c.skip || []).includes(s)) return false;
  const n = diff(s, c.date);
  if (c.repeat === 'once') return n === 0;
  if (n < 0) return false;
  if (c.repeat === 'daily') return true;
  if (c.repeat === 'weekdays') { const k = parse(s).getDay(); return k > 0 && k < 6; }
  return c.repeat === 'weekly' ? n % 7 === 0 : n % 14 === 0;
};
export const classesFor = (st, s) => st.classes.filter((c) => onDate(c, s)).sort((a, b) => a.start.localeCompare(b.start));
export const weekOf = (s) => { const k = parse(s).getDay(); return Array.from({ length: 7 }, (_, i) => addDays(s, i - k)); };

// ---- tasks and clash checking ----
export const taskOn = (t, s) => {
  if (!t.due) return false;
  const rep = !!t.repeat && t.repeat !== 'once';
  if (rep ? (t.doneDays || []).includes(s) : t.done) return false;
  return onDate({ date: t.due.date, repeat: t.repeat || 'once', skip: [] }, s);
};
export const eventsOn = (st, s) => [
  ...st.classes.filter((c) => onDate(c, s)).map((c) => ({ kind: 'class', title: c.subject, start: c.start, end: c.end, color: c.color })),
  ...(st.tasks || []).filter((t) => taskOn(t, s)).map((t) => ({ kind: 'task', title: t.text, start: t.due.time, end: t.until && t.until > t.due.time ? t.until : t.due.time })),
].sort((a, b) => a.start.localeCompare(b.start));
const hit = (a, b) => {
  const pa = a.start === a.end, pb = b.start === b.end;
  if (pa && pb) return a.start === b.start;
  if (pa) return b.start <= a.start && a.start < b.end;
  if (pb) return a.start <= b.start && b.start < a.end;
  return a.start < b.end && b.start < a.end;
};
export const findClash = (st, c) => {
  const today = ymd(new Date());
  const from = c.date < today ? today : c.date;
  for (let i = 0; i < 120; i++) {
    const day = addDays(from, i);
    if (!onDate(c, day)) continue;
    for (const e of eventsOn(st, day)) if (hit(c, e)) return { ...e, day };
  }
  return null;
};
export const clashText = (k, f) =>
  `The time has been taken by "${k.title}" (${f(k.start)}${k.end !== k.start ? ' - ' + f(k.end) : ''} on ${parse(k.day).toDateString()}). Choose another time.`;

// ---- learned (frequent) items ----
export const habitKey = (kind, x) => (kind === 'c'
  ? [String(x.subject || '').trim().toLowerCase(), String(x.type || '').trim().toLowerCase(), x.start, x.end].join('|')
  : String(x.text || '').trim().toLowerCase());
const habitValue = (kind, x) => (kind === 'c'
  ? { subject: String(x.subject).trim(), type: x.type || '', room: x.room || '', teacher: x.teacher || '', start: x.start, end: x.end, noEnd: !!x.noEnd || x.end === x.start, repeat: x.repeat || 'once', color: x.color }
  : { text: String(x.text).trim(), time: x.due ? x.due.time : '', until: x.until || '', repeat: x.repeat || 'once' });
export const bumpHabit = (st, kind, x) => {
  const h = st.habits || {};
  const store = h[kind] || {};
  const k = habitKey(kind, x);
  const cur = store[k];
  return { ...h, [kind]: { ...store, [k]: { n: (cur ? cur.n : 0) + 1, v: habitValue(kind, x), hidden: cur ? !!cur.hidden : false } } };
};
export const favorites = (st, kind, min = 3) => {
  const store = (st.habits && st.habits[kind]) || {};
  const live = {};
  for (const x of kind === 'c' ? st.classes || [] : st.tasks || []) {
    const k = habitKey(kind, x);
    if (!live[k]) live[k] = { n: 0, x };
    live[k].n += 1;
  }
  const out = [];
  for (const k of new Set([...Object.keys(store), ...Object.keys(live)])) {
    const s = store[k];
    const l = live[k];
    const n = Math.max(s ? s.n : 0, l ? l.n : 0);
    if (n < min || (s && s.hidden)) continue;
    out.push({ key: k, n, v: s ? s.v : habitValue(kind, l.x) });
  }
  return out.sort((a, b) => b.n - a.n).slice(0, 12);
};

// ---- step ticks ----
export const tickKey = (id, date) => date + '|' + id;
export const stepsDone = (st, id, date) => (st.ticks && st.ticks[tickKey(id, date)]) || [];
export const toggleStep = (st, id, date, sid) => {
  const cur = stepsDone(st, id, date);
  return { ...(st.ticks || {}), [tickKey(id, date)]: cur.includes(sid) ? cur.filter((x) => x !== sid) : [...cur, sid] };
};

// ---- learning mode: plan, progress, streak ----
export const planItems = (st, date) => {
  const out = [];
  const actDone = (st.doneAct && st.doneAct[date]) || {};
  for (const c of classesFor(st, date)) {
    out.push({ kind: 'c', id: c.id, title: c.subject, start: c.start, end: c.noEnd ? c.start : c.end, done: !!actDone[c.id], steps: (c.steps || []).length, stepsDone: stepsDone(st, c.id, date).length, color: c.color });
  }
  for (const t of st.tasks || []) {
    if (!t.due) continue;
    if (!onDate({ date: t.due.date, repeat: t.repeat || 'once', skip: [] }, date)) continue;
    const rep = !!t.repeat && t.repeat !== 'once';
    out.push({ kind: 't', id: t.id, title: t.text, start: t.due.time, end: t.until && t.until > t.due.time ? t.until : t.due.time, done: rep ? (t.doneDays || []).includes(date) : !!t.done, steps: (t.steps || []).length, stepsDone: stepsDone(st, t.id, rep ? date : 'once').length, color: '#5B7CFA' });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
};
export const dayProgress = (st, date) => {
  const items = planItems(st, date);
  return { items, total: items.length, done: items.filter((x) => x.done).length };
};
export const streakOf = (st, today) => {
  const plan = st.plan || {};
  let d = plan[today] === 'done' ? today : addDays(today, -1);
  let n = 0;
  while (plan[d] === 'done' && n < 365) { n += 1; d = addDays(d, -1); }
  return n;
};
export const toggleItemDone = (st, item, date) => {
  if (item.kind === 'c') {
    const day = { ...((st.doneAct && st.doneAct[date]) || {}) };
    day[item.id] = !day[item.id];
    return { doneAct: { ...(st.doneAct || {}), [date]: day } };
  }
  return { tasks: st.tasks.map((t) => {
    if (t.id !== item.id) return t;
    const rep = !!t.repeat && t.repeat !== 'once';
    if (!rep) return { ...t, done: !t.done };
    const d = t.doneDays || [];
    return { ...t, doneDays: d.includes(date) ? d.filter((x) => x !== date) : [...d, date] };
  }) };
};
