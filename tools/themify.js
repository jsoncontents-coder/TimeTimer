// One-time helper: makes the app's main color follow the chosen app theme.
// Run it once from the project folder: node tools/themify.js
const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const SKIP = ['theme.js', 'Splash.js', 'config.js', 'exportDoc.js', 'cloud.js', 'auth.js', 'polar.js', 'share.js', 'billing.js', 'plus.js', 'alarms.js', 'data.js'];
const MAP = { '#00C16E': 'T.g', '#E6F9F0': 'T.light', '#0B7A55': 'T.dark' };

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}
const files = [...walk('src'), 'App.js'].filter((f) => !SKIP.includes(path.basename(f)));
let changed = 0;

for (const file of files) {
  let src = fs.readFileSync(file, 'utf8');
  if (/import\s+\{[^}]*\bT\b[^}]*\}\s+from ['"][./]*theme['"]/.test(src)) continue;
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'] });
  const edits = [];
  let lastImportEnd = 0;
  const insideFunction = (p) => !!p.findParent((q) => q.isFunction());

  traverse(ast, {
    ImportDeclaration(p) { lastImportEnd = Math.max(lastImportEnd, p.node.end); },
    Identifier(p) {
      if (p.node.name !== 'G' || !p.isReferencedIdentifier() || !insideFunction(p)) return;
      edits.push([p.node.start, p.node.end, 'T.g']);
    },
    StringLiteral(p) {
      const to = MAP[p.node.value];
      if (!to || !insideFunction(p)) return;
      const parent = p.parent;
      if (parent.type === 'ImportDeclaration' || (parent.type === 'ObjectProperty' && parent.key === p.node)) return;
      edits.push([p.node.start, p.node.end, parent.type === 'JSXAttribute' ? '{' + to + '}' : to]);
    },
  });
  if (!edits.length) continue;

  edits.sort((a, b) => b[0] - a[0]).forEach(([s, e, r]) => { src = src.slice(0, s) + r + src.slice(e); });
  const rel = path.relative(path.dirname(file), 'src').replace(/\\/g, '/') || '.';
  const imp = "\nimport { T } from '" + (rel === '.' ? './theme' : (rel.startsWith('.') ? rel : './' + rel) + '/theme') + "';";
  src = src.slice(0, lastImportEnd) + imp + src.slice(lastImportEnd);
  fs.writeFileSync(file, src);
  changed++;
  console.log('themed', file, '(' + edits.length + ' places)');
}

const fix = (file, pairs) => {
  if (!fs.existsSync(file)) return;
  let s = fs.readFileSync(file, 'utf8');
  pairs.forEach(([a, b]) => { s = s.split(a).join(b); });
  fs.writeFileSync(file, s);
};
fix('src/screens/Timetable.js', [
  ['<View style={s.head}>', '<View style={[s.head, { backgroundColor: T.g }]}>'],
  ["'#E6FFF3'", "'rgba(255,255,255,0.92)'"],
  ["'#B8F5D8'", "'rgba(255,255,255,0.72)'"],
]);
fix('src/screens/AddClass.js', [['s.on]', '{ backgroundColor: T.g }]']]);
console.log('Done. Files changed:', changed);
