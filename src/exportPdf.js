import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { classesFor, parse, weekOf, ymd } from './data';
import { fmt12 } from './timefmt';

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dateText = (s) => DAYS[parse(s).getDay()] + '<br/><span>' + esc(parse(s).toDateString().slice(4)) + '</span>';
const steps = (list) => (list && list.length ? '<ol>' + list.map((x) => '<li>' + esc(x.text) + '</li>').join('') + '</ol>' : '');

export async function exportPdf(st) {
  const days = weekOf(ymd(new Date()));

  const classRows = days.map((d) => {
    const list = classesFor(st, d);
    if (!list.length) return '<tr><td class="day">' + dateText(d) + '</td><td colspan="5" class="none">Nothing planned</td></tr>';
    return list.map((c, i) => '<tr>'
      + (i === 0 ? '<td class="day" rowspan="' + list.length + '">' + dateText(d) + '</td>' : '')
      + '<td class="tm">' + esc(fmt12(c.start)) + '</td>'
      + '<td class="tm">' + (c.noEnd ? '-' : esc(fmt12(c.end))) + '</td>'
      + '<td><b>' + esc(c.subject) + '</b></td>'
      + '<td>' + esc([c.type, c.room, c.teacher].filter(Boolean).join(', ')) + '</td>'
      + '<td>' + steps(c.steps) + '</td></tr>').join('');
  }).join('');

  const taskRows = st.tasks.map((t) => '<tr>'
    + '<td class="day">' + (t.due ? dateText(t.due.date) : '-') + '</td>'
    + '<td class="tm">' + (t.due ? esc(fmt12(t.due.time)) : '-') + '</td>'
    + '<td class="tm">' + (t.due && t.until ? esc(fmt12(t.until)) : '-') + '</td>'
    + '<td colspan="2"><b>' + esc(t.text) + '</b>' + (t.repeat && t.repeat !== 'once' ? ' <i>(repeats ' + esc(t.repeat) + ')</i>' : '') + '</td>'
    + '<td>' + steps(t.steps) + '</td></tr>').join('');

  const head = '<tr><th>Date</th><th>Start</th><th>End</th><th>Activity</th><th>Details</th><th>Sub-activities</th></tr>';
  const taskHead = '<tr><th>Date</th><th>Start</th><th>End</th><th colspan="2">Task</th><th>Sub-tasks</th></tr>';
  const html = '<html><head><meta charset="utf-8"/><style>'
    + '@page{margin:18px}body{font-family:Arial,sans-serif;color:#1C2421;font-size:12px;-webkit-print-color-adjust:exact}'
    + 'h1{color:#00C16E;margin:0 0 2px;font-size:22px}h2{margin:18px 0 6px;font-size:15px}p.sub{margin:0 0 10px;color:#555}'
    + 'table{width:100%;border-collapse:collapse;table-layout:fixed;page-break-inside:auto}tr{page-break-inside:avoid}'
    + 'th,td{border:1px solid #1C2421;padding:5px 6px;vertical-align:top;text-align:left;word-wrap:break-word}'
    + 'th{background:#00C16E;color:#fff}th:nth-child(1),td.day{width:84px}th:nth-child(2),th:nth-child(3),td.tm{width:62px}'
    + 'td.day{background:#E6F9F0;font-weight:bold}td.day span{font-weight:normal;color:#555}td.none{color:#999;font-style:italic}'
    + 'ol{margin:0;padding-left:16px}'
    + '</style></head><body><h1>' + esc(st.title || 'My timetable') + '</h1><p class="sub">Week of ' + esc(parse(days[0]).toDateString()) + '</p>'
    + '<table>' + head + classRows + '</table>'
    + (st.tasks.length ? '<h2>Tasks</h2><table>' + taskHead + taskRows + '</table>' : '')
    + '</body></html>';

  const { uri } = await Print.printToFileAsync({ html, width: 842, height: 595 }); // A4 landscape
  if (!(await Sharing.isAvailableAsync())) throw new Error('no-share');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share timetable' });
}
