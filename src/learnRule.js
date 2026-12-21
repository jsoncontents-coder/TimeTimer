import { ymd } from './data';
import { fmt12 } from './timefmt';

export const LEARN_WAIT_MIN = 5;

export function tickBlock(st, start, date, done) {
  if (!st.learnMode || done || !start) return null;
  const now = new Date();
  const today = ymd(now);
  if (date < today) return null;
  if (date > today) return 'This one is for a later day. You can tick it when the day comes.';
  const [h, m] = start.split(':').map(Number);
  const open = h * 60 + m + LEARN_WAIT_MIN;
  const cur = now.getHours() * 60 + now.getMinutes();
  if (cur >= open) return null;
  const hh = String(Math.floor(open / 60)).padStart(2, '0');
  const mm = String(open % 60).padStart(2, '0');
  return 'Learning mode: you can tick this ' + LEARN_WAIT_MIN + ' minutes after it starts, at ' + fmt12(hh + ':' + mm) + '.';
}
