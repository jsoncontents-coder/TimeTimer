const fs = require('fs');
const p = JSON.parse(fs.readFileSync('src/policy.json', 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fill = (s) => esc(s.replace(/\{dev\}/g, p.developer).replace(/\{contact\}/g, p.contact));
let body = '';
p.sections.forEach((s, i) => {
  body += '<h2>' + (i + 1) + '. ' + esc(s.h) + '</h2>\n';
  (s.p || []).forEach((t) => { body += '<p>' + fill(t) + '</p>\n'; });
  if (s.b && s.b.length) body += '<ul>' + s.b.map((t) => '<li>' + fill(t) + '</li>').join('') + '</ul>\n';
});
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TimerScheduler Privacy Policy</title>
<style>
  :root { --bg: #f2f4f3; --card: #ffffff; --ink: #1c2421; --muted: #7a8580; --accent: #00c16e; }
  @media (prefers-color-scheme: dark) { :root { --bg: #0e1512; --card: #17211c; --ink: #e8efeb; --muted: #93a099; } }
  body { margin: 0; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.6; }
  header { background: var(--accent); color: #fff; padding: 28px 20px; }
  header h1 { margin: 0; font-size: 1.6rem; }
  header p { margin: 6px 0 0; opacity: .9; }
  main { max-width: 720px; margin: 0 auto; padding: 20px; }
  section { background: var(--card); border-radius: 16px; padding: 4px 20px 16px; }
  h2 { font-size: 1.05rem; margin: 20px 0 6px; }
  ul { padding-left: 20px; }
  li { margin-bottom: 4px; }
  footer { text-align: center; color: var(--muted); font-size: .85rem; padding: 20px; }
</style>
</head>
<body>
<header><h1>TimerScheduler Privacy Policy</h1><p>Effective ${esc(p.date)}</p></header>
<main><section>
${body}</section></main>
<footer>TimerScheduler by ${esc(p.developer)}</footer>
</body>
</html>
`;
fs.writeFileSync('privacy.html', html);
console.log('privacy.html OK');
