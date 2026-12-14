#!/usr/bin/env node
/* ==========================================================================
   i18n string extractor.

   Scans the built English HTML in dist/ and prints every user-visible string
   that is not yet covered by content/i18n/<lang>.json.

   Usage:
     node build/i18n-extract.js            # list strings missing for all languages
     node build/i18n-extract.js ru         # only for Russian
     node build/i18n-extract.js --json     # machine readable
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const i18n = require('./lib/i18n');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const TAG_RE = /(<[^>]+>|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->)/g;

function walk(dir, out) {
  out = out || [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'admin' || e.name === 'assets') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

/** Strings that are not prose and should never be sent for translation. */
function isProse(t) {
  if (t.length < 2) return false;
  if (/^[\d\s+\-.,:;()%$€£¥#*\/\\|]+$/.test(t)) return false;       // numbers / punctuation only
  if (/^[\w.+-]+@[\w.-]+$/.test(t)) return false;                    // e-mail
  if (/^https?:\/\//.test(t)) return false;                          // URL
  if (/^#[0-9a-fA-F]{3,8}$/.test(t)) return false;                   // hex colour
  if (/^&[a-z]+;$/.test(t)) return false;                            // bare entity
  if (/^[A-Z0-9]{2,6}$/.test(t) && t.length <= 5) return false;      // short all-caps codes (CE, OEM, ROHS..)
  if (/^(OEM|ODM|B2B|PTFE|UHMWPE|PE|PP|ABS|PET|CE|RoHS|ISO|MOQ|USD|EUR|FAQ|USA|UK|AI|QR|LED|UV|GB|CN|SKU|FDA|GCC)$/i.test(t)) return false;
  return true;
}

/** Collect translatable strings from one HTML file. */
function collect(html) {
  const set = new Set();
  const parts = html.split(TAG_RE);
  for (const part of parts) {
    if (!part) continue;
    if (part[0] === '<') {
      if (part.startsWith('<!--') || part.startsWith('<script') || part.startsWith('<style')) continue;
      const re = /\s(?:aria-label|alt|title|placeholder|content)="([^"]*)"/g;
      let m;
      while ((m = re.exec(part))) {
        const v = (m[1] || '').trim().replace(/\s+/g, ' ');
        if (isProse(v)) set.add(v);
      }
    } else {
      const t = part.trim().replace(/\s+/g, ' ');
      if (isProse(t)) set.add(t);
    }
  }
  return [...set];
}

function main() {
  const argv = process.argv.slice(2);
  const jsonMode = argv.includes('--json');
  const only = argv.find((a) => !a.startsWith('--'));

  if (!fs.existsSync(DIST)) {
    console.error('dist/ not found — run: node build/build.js');
    process.exit(1);
  }

  const { languages } = i18n.loadLanguages();
  const targets = languages.filter((l) => l.code !== 'en' && (!only || l.code === only));
  // Only the English source pages (root-level), not the translated copies.
  const files = walk(DIST).filter((f) => !/dist[\\/](ru|es|fr|de|ar|ja|th|ko)[\\/]/.test(f));

  // All unique strings in the English site.
  const all = new Set();
  files.forEach((f) => collect(fs.readFileSync(f, 'utf8')).forEach((s) => all.add(s)));

  const result = {};
  targets.forEach((l) => {
    const dict = i18n.loadDict(l.code);
    const missing = [...all].filter((s) => dict[s] === undefined).sort();
    result[l.code] = { total: all.size, covered: all.size - missing.length, missing };
  });

  if (jsonMode) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log('Unique translatable strings in English site: ' + all.size + '\n');
  Object.keys(result).forEach((code) => {
    const r = result[code];
    console.log(
      code + ': ' + r.covered + '/' + r.total + ' covered, ' +
      r.missing.length + ' missing (' + Math.round((r.covered / r.total) * 100) + '%)'
    );
  });

  if (only && result[only]) {
    console.log('\nMissing for ' + only + ':');
    result[only].missing.forEach((s) => console.log('  ' + JSON.stringify(s)));
  }
}

main();
