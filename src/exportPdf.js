import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { classesFor, parse, weekOf, ymd } from './data';
import { fmt12 } from './timefmt';

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export async function exportPdf(st) {
  const today = ymd(new Date());
  const days = weekOf(today);
  const body = days.map((d) => {
    const list = classesFor(st, d);
    const rows = list.length
      ? '<table>' + list.map((c) => '<tr><td class="t">' + esc(fmt12(c.start) + (c.noEnd ? '' : ' - ' + fmt12(c.end))) + '</td><td><b>' + esc(c.subject) + '</b>' + (c.room ? ' &middot; ' + esc(c.room) : '') + '</td></tr>').join('') + '</table>'
      : '<p class="n">Nothing planned</p>';
    return '<h3>' + DAYS[parse(d).getDay()] + ' <span>' + esc(parse(d).toDateString().slice(4)) + '</span></h3>' + rows;
  }).join('');
  const tasks = st.tasks.length
    ? '<h3>Tasks</h3><table>' + st.tasks.map((t) => '<tr><td class="t">' + esc(t.due ? fmt12(t.due.time) : '') + '</td><td>' + esc(t.text) + '</td></tr>').join('') + '</table>'
    : '';
  const html = '<html><head><meta charset="utf-8"/><style>'
    + 'body{font-family:Arial,sans-serif;color:#1C2421;padding:24px}h1{color:#00C16E;margin:0 0 4px}h3{margin:18px 0 6px;border-bottom:2px solid #00C16E;padding-bottom:4px}h3 span{color:#7A8580;font-weight:normal;font-size:13px}'
    + 'table{width:100%;border-collapse:collapse}td{padding:6px 4px;border-bottom:1px solid #E8ECEA;font-size:14px}.t{width:130px;color:#7A8580}.n{color:#B5BDB9;font-size:13px}'
    + '</style></head><body><h1>' + esc(st.title || 'My timetable') + '</h1><p>Week of ' + esc(parse(days[0]).toDateString()) + '</p>' + body + tasks + '</body></html>';
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('no-share');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share timetable' });
}
