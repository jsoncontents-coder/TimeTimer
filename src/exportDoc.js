// Builds the editable export document and saves it as PDF, Word, web page, Excel (CSV) or text.
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { classesFor, parse, weekOf, ymd } from './data';
import { fmt12 } from './timefmt';

export const COLORS = ['#1C2421', '#FFFFFF', '#00C16E', '#0B7A55', '#5B7CFA', '#9C6ADE', '#E5617A', '#F0A030', '#3BA6C9', '#E6F9F0', '#FFF3E0', '#EEEEEE'];
export const DEFAULT_STYLE = { textColor: '#1C2421', headColor: '#00C16E', headText: '#FFFFFF', borderColor: '#1C2421', pageColor: '#FFFFFF', margin: 'M', font: 'M', border: 'M' };
export const FORMATS = [
  { id: 'pdf', label: 'PDF', ext: 'pdf', mime: 'application/pdf' },
  { id: 'word', label: 'Word', ext: 'doc', mime: 'application/msword' },
  { id: 'html', label: 'Web page', ext: 'html', mime: 'text/html' },
  { id: 'csv', label: 'Excel (CSV)', ext: 'csv', mime: 'text/csv' },
  { id: 'txt', label: 'Text', ext: 'txt', mime: 'text/plain' },
];

const HEAD = ['Date', 'Start', 'End', 'Activity', 'Details', 'Sub-activities'];
const TASK_HEAD = ['Date', 'Start', 'End', 'Task', 'Details', 'Sub-tasks'];
const lines = (list) => (list || []).map((x, i) => (i + 1) + '. ' + x.text).join('\n');

// The starting content comes from the timetable. Editing it never changes the real timetable.
export function buildModel(st) {
  const days = weekOf(ymd(new Date()));
  const rows = [];
  days.forEach((d) => {
    const list = classesFor(st, d);
    const label = parse(d).toDateString();
    if (!list.length) { rows.push([label, '', '', 'Nothing planned', '', '']); return; }
    list.forEach((c) => rows.push([label, fmt12(c.start), c.noEnd ? '-' : fmt12(c.end), c.subject, [c.type, c.room, c.teacher].filter(Boolean).join(', '), lines(c.steps)]));
  });
  const tables = [{ name: 'Timetable', head: [...HEAD], rows }];
  if ((st.tasks || []).length) {
    tables.push({
      name: 'Tasks', head: [...TASK_HEAD],
      rows: st.tasks.map((t) => [t.due ? parse(t.due.date).toDateString() : '', t.due ? fmt12(t.due.time) : '', t.due && t.until ? fmt12(t.until) : '', t.text, t.repeat && t.repeat !== 'once' ? 'Repeats ' + t.repeat : '', lines(t.steps)]),
    });
  }
  return { title: st.title || 'My timetable', subtitle: 'Week of ' + parse(days[0]).toDateString(), tables };
}

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');

export function toHtml(m, s, word) {
  const pad = { S: 12, M: 24, L: 40 }[s.margin] || 24;
  const fs = { S: 11, M: 13, L: 15 }[s.font] || 13;
  const bw = { S: 1, M: 1.5, L: 3 }[s.border] || 1.5;
  const tables = m.tables.map((t) => '<h2>' + esc(t.name) + '</h2><table><tr>' + t.head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr>'
    + t.rows.map((r) => '<tr>' + t.head.map((_, i) => '<td>' + esc(r[i]) + '</td>').join('') + '</tr>').join('') + '</table>').join('');
  const css = '@page{margin:0}html,body{margin:0;padding:0;background:' + s.pageColor + '}'
    + 'body{font-family:Arial,sans-serif;color:' + s.textColor + ';font-size:' + fs + 'px;-webkit-print-color-adjust:exact}'
    + '.page{padding:' + pad + 'px;background:' + s.pageColor + '}h1{margin:0 0 2px;font-size:' + (fs + 10) + 'px;color:' + s.headColor + '}'
    + 'h2{margin:16px 0 6px;font-size:' + (fs + 3) + 'px}p.sub{margin:0 0 8px}'
    + 'table{width:100%;border-collapse:collapse;table-layout:fixed}tr{page-break-inside:avoid}'
    + 'th,td{border:' + bw + 'px solid ' + s.borderColor + ';padding:5px 6px;vertical-align:top;text-align:left;word-wrap:break-word}'
    + 'th{background:' + s.headColor + ';color:' + s.headText + '}';
  const body = '<div class="page"><h1>' + esc(m.title) + '</h1><p class="sub">' + esc(m.subtitle) + '</p>' + tables + '</div>';
  const ns = word ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"' : '';
  return '<html' + ns + '><head><meta charset="utf-8"/><title>' + esc(m.title) + '</title><style>' + css + '</style></head><body>' + body + '</body></html>';
}

const csvCell = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const toCsv = (m) => '\uFEFF' + m.tables.map((t) => [t.name, t.head, ...t.rows].map((r) => (Array.isArray(r) ? r.map(csvCell).join(',') : csvCell(r))).join('\r\n')).join('\r\n\r\n');
const toText = (m) => m.title + '\n' + m.subtitle + '\n\n' + m.tables.map((t) => t.name.toUpperCase() + '\n' + t.rows.map((r) => r.filter(Boolean).join(' | ')).join('\n')).join('\n\n');

export async function saveAs(kind, m, s) {
  const f = FORMATS.find((x) => x.id === kind);
  if (!f) throw new Error('unsupported-format');
  let uri;
  if (kind === 'pdf') {
    uri = (await Print.printToFileAsync({ html: toHtml(m, s, false), width: 842, height: 595 })).uri;
  } else {
    const text = kind === 'csv' ? toCsv(m) : kind === 'txt' ? toText(m) : toHtml(m, s, kind === 'word');
    const filename = (m.title || 'timetable').replace(/[^\w\-]+/g, '_') + '.' + f.ext;
    const file = new File(Paths.cache, filename);
    file.create({ overwrite: true });
    file.write(text);
    uri = file.uri;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('no-share');
  await Sharing.shareAsync(uri, { mimeType: f.mime, dialogTitle: 'Save or share', UTI: kind === 'pdf' ? 'com.adobe.pdf' : undefined });
}
