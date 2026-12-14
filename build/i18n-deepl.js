#!/usr/bin/env node
/* ==========================================================================
   i18n-deepl.js — batch-fill the translation dictionaries with DeepL.

   Sends every missing English string to the DeepL API (free tier:
   api-free.deepl.com, 1M chars / month) and merges the result into
   content/i18n/<lang>.json.  Skips keys that already exist.

   Usage:
     DEEPL_KEY=xxxx node build/i18n-deepl.js              # all languages
     DEEPL_KEY=xxxx node build/i18n-deepl.js es fr de     # selected
     DEEPL_KEY=xxxx node build/i18n-deepl.js --dry

   DeepL target codes:
     en -> ru, es, fr, de, ar, ja, th, ko  (all supported)
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const I18N_DIR = path.join(ROOT, 'content', 'i18n');
const DIST = path.join(ROOT, 'dist');
const KEY = process.env.DEEPL_KEY || '';

const TAG_RE = /(<[^>]+>|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->)/g;

// DeepL uses its own target codes; these are the only differences from ISO.
const DEEPL_TARGET = { ru: 'RU', es: 'ES', fr: 'FR', de: 'DE', ar: 'AR', ja: 'JA', th: 'TH', ko: 'KO' };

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
  if (/^(English|Русский|Español|Français|Deutsch|العربية|日本語|ไทย|한국어)$/.test(t)) return false;
  if (/^🌐 /.test(t)) return false;
  // JSON-LD blocks picked up by the text walker
  if (/^\{ "/.test(t) || /"@context"/.test(t)) return false;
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

function post(pathname, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = https.request({
      hostname: 'api-free.deepl.com',
      path: pathname,
      method: 'POST',
      timeout: 60000,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        'Authorization': 'DeepL-Auth-Key ' + KEY,
        'User-Agent': 'yada-site-i18n/1.0'
      }
    }, (res) => {
      let buf = '';
      res.on('data', (c) => { buf += c; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try { resolve(JSON.parse(buf)); } catch (e) { reject(new Error('bad json')); }
        } else {
          reject(new Error('HTTP ' + res.statusCode + ' ' + buf.slice(0, 200)));
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    req.write(data);
    req.end();
  });
}

async function main() {
  if (!KEY) { console.error('DEEPL_KEY env var is required'); process.exit(1); }
  const argv = process.argv.slice(2);
  const dry = argv.includes('--dry');
  const codes = argv.filter((a) => /^(ru|es|fr|de|ar|ja|th|ko)$/.test(a));
  const languages = codes.length ? codes : ['ru', 'es', 'fr', 'de', 'ar', 'ja', 'th', 'ko'];

  const strings = collect();
  console.log('English strings collected: ' + strings.length);

  // DeepL accepts up to 50 texts per request.
  const CHUNK = 40;

  for (const code of languages) {
    const target = DEEPL_TARGET[code];
    const dict = loadDict(code);
    const missing = strings.filter((s) => dict[s] === undefined);
    console.log('\n[' + code + '] missing ' + missing.length + ' ...');
    if (!missing.length) continue;

    let done = 0;
    for (let i = 0; i < missing.length; i += CHUNK) {
      const chunk = missing.slice(i, i + CHUNK);
      let out;
      try {
        out = await post('/v2/translate', {
          text: chunk,
          source_lang: 'EN',
          target_lang: target,
          preserve_formatting: true
        });
      } catch (e) {
        console.log('  error at chunk ' + i + ': ' + e.message);
        await new Promise((r) => setTimeout(r, 3000));
        try { out = await post('/v2/translate', { text: chunk, source_lang: 'EN', target_lang: target, preserve_formatting: true }); }
        catch (e2) { console.log('  retry failed, skipping chunk'); continue; }
      }
      const arr = (out && out.translations) || [];
      arr.forEach((t, j) => {
        if (t && t.text && chunk[j] !== undefined) { dict[chunk[j]] = t.text; done++; }
      });
      process.stdout.write('  ' + Math.min(i + CHUNK, missing.length) + '/' + missing.length + '\r');
    }
    console.log('  translated ' + done + '/' + missing.length);
    if (!dry) {
      fs.writeFileSync(path.join(I18N_DIR, code + '.json'), JSON.stringify(dict, null, 2));
      console.log('  saved ' + code + '.json (' + Object.keys(dict).length + ' entries)');
    }
  }
  console.log('\nDone.');
}

main().catch((e) => { console.error('FATAL', e); process.exit(1); });
