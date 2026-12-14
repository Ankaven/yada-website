#!/usr/bin/env node
/* ==========================================================================
   i18n-translate.js — fill the translation dictionaries automatically.

   Reads every user-visible English string from the built dist/ English pages,
   sends the missing ones to the MyMemory public translation API and writes
   the result into content/i18n/<lang>.json.

   Zero cost, no API key.  Quality is good for UI text and product specs;
   long marketing prose should still be reviewed by a native speaker.

   Usage:
     node build/i18n-translate.js                 # all languages
     node build/i18n-translate.js ru es           # selected languages
     node build/i18n-translate.js --limit 50      # first N missing strings only
     node build/i18n-translate.js --dry           # do not write files

   The script is resumable: it skips strings already present in the dictionary.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const I18N_DIR = path.join(ROOT, 'content', 'i18n');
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

function isProse(t) {
  if (t.length < 2) return false;
  if (/^[\d\s+\-.,:;()%$€£¥#*\/\\|]+$/.test(t)) return false;
  if (/^[\w.+-]+@[\w.-]+$/.test(t)) return false;
  if (/^https?:\/\//.test(t)) return false;
  if (/^#[0-9a-fA-F]{3,8}$/.test(t)) return false;
  if (/^&[a-z]+;$/.test(t)) return false;
  if (/^[A-Z0-9]{2,6}$/.test(t) && t.length <= 5) return false;
  if (/^(OEM|ODM|B2B|PTFE|UHMWPE|PE|PP|ABS|PET|CE|RoHS|ISO|MOQ|USD|EUR|FAQ|USA|UK|AI|QR|LED|UV|GB|CN|SKU|FDA|GCC)$/i.test(t)) return false;
  // Language names in the switcher must stay in their own language.
  if (/^(English|Русский|Español|Français|Deutsch|العربية|日本語|ไทย|한국어)$/.test(t)) return false;
  if (/^🌐 /.test(t)) return false;
  return true;
}

function collect() {
  const files = walk(DIST).filter((f) => !/dist[\\/](ru|es|fr|de|ar|ja|th|ko)[\\/]/.test(f));
  const set = new Set();
  files.forEach((f) => {
    const h = fs.readFileSync(f, 'utf8');
    h.split(TAG_RE).forEach((p) => {
      if (!p || p[0] === '<') return;
      const t = p.trim().replace(/\s+/g, ' ');
      if (isProse(t)) set.add(t);
    });
  });
  return [...set];
}

function loadDict(code) {
  const file = path.join(I18N_DIR, code + '.json');
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return {}; }
}

function saveDict(code, dict) {
  fs.writeFileSync(path.join(I18N_DIR, code + '.json'), JSON.stringify(dict, null, 2));
}

function translate(text, target, tries) {
  tries = tries || 0;
  const langpair = 'en|' + target;
  const url =
    'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) +
    '&langpair=' + encodeURIComponent(langpair);

  return new Promise((resolve) => {
    const req = https.get(url, { timeout: 20000, headers: { 'User-Agent': 'yada-site-translator/1.0' } }, (res) => {
      let buf = '';
      res.on('data', (c) => { buf += c; });
      res.on('end', () => {
        try {
          const d = JSON.parse(buf);
          const out = d && d.responseData && d.responseData.translatedText;
          if (out && out.trim()) resolve(out.trim());
          else resolve(null);
        } catch (e) { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const argv = process.argv.slice(2);
  const dry = argv.includes('--dry');
  const limitIdx = argv.indexOf('--limit');
  const limit = limitIdx >= 0 ? parseInt(argv[limitIdx + 1], 10) : Infinity;
  const codes = argv.filter((a) => /^(ru|es|fr|de|ar|ja|th|ko)$/.test(a));

  const languages = codes.length ? codes : ['ru', 'es', 'fr', 'de', 'ar', 'ja', 'th', 'ko'];
  const strings = collect();
  console.log('Total unique English strings: ' + strings.length);

  for (const code of languages) {
    const dict = loadDict(code);
    const missing = strings.filter((s) => dict[s] === undefined).slice(0, limit);
    console.log('\n[' + code + '] missing: ' + missing.length + ' (of ' + strings.length + ')');
    if (!missing.length) continue;

    let done = 0, failed = 0;
    for (const s of missing) {
      const out = await translate(s, code);
      if (out) { dict[s] = out; done++; }
      else failed++;
      if (done % 10 === 0) process.stdout.write('  ' + done + '/' + missing.length + '\r');
      await sleep(150); // be polite to the free API (rate limit ~ 5 req/s)
    }
    console.log('  done ' + done + ', failed ' + failed);
    if (!dry) saveDict(code, dict);
  }
  console.log('\nFinished.');
}

main();
