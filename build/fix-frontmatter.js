#!/usr/bin/env node
/* One-off: rewrite every front-matter block with proper YAML quoting.
   Fixes values containing ": " which break YAML parsing. */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const ROOT = path.resolve(__dirname, '..');

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (entry.name.endsWith('.md')) out.push(p);
  }
  return out;
}

const files = walk(path.join(ROOT, 'content'), []);
let fixed = 0;

for (const file of files) {
  const raw = fs.readFileSync(file, 'utf8');
  if (!raw.startsWith('---')) continue;
  const end = raw.indexOf('\n---', 3);
  if (end === -1) continue;

  const head = raw.slice(3, end);
  const body = raw.slice(end + 4).replace(/^\r?\n/, '');

  // Parse loosely: top-level "key: value" lines and "- " list items / nested maps.
  // Safer: try yaml first; if it fails, repair by quoting offending scalar values.
  let data;
  try {
    data = yaml.load(head);
  } catch (err) {
    const lines = head.split('\n');
    const repaired = lines.map((line) => {
      const m = line.match(/^(\s*)([A-Za-z_][\w-]*):[ \t]+(.+)$/);
      if (!m) return line;
      const [, indent, key, value] = m;
      if (/^["'\[{]/.test(value.trim())) return line;      // already quoted / flow style
      if (/^[-?]/.test(value.trim())) return line;         // list item, leave alone
      return indent + key + ': ' + JSON.stringify(value);
    }).join('\n');
    data = yaml.load(repaired);
    fixed++;
    console.log('repaired', path.relative(ROOT, file));
  }

  const dumped = yaml.dump(data, { lineWidth: -1, quotingType: '"', forceQuotes: false });
  fs.writeFileSync(file, '---\n' + dumped + '---\n\n' + body, 'utf8');
}

console.log('\nfront matter normalised in ' + files.length + ' files (' + fixed + ' needed repair)');
