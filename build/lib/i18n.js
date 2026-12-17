/* ==========================================================================
   YADA — i18n post-processor

   Strategy (minimum-change):
     1. English pages are generated exactly as before (unchanged logic).
     2. For each extra language, the English HTML is copied and its human
        readable text is swapped using a dictionary of
             "English source string" -> "translated string"
        stored in content/i18n/<code>.json.
     3. Strings missing from the dictionary fall back to English, so a
        partially translated language still produces a valid page.
     4. Internal links, the language switcher, hreflang and <html lang/dir>
        are handled here; the page generators know nothing about languages.

   The dictionary is keyed by the *exact* English text the build produced, so
   editing copy in the CMS changes the source key -> first build with an
   untranslated string shows that string in English. Use
   `node build/i18n-extract.js` to list newly seen strings and add them.
   ========================================================================== */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const I18N_DIR = path.join(ROOT, 'content', 'i18n');

/* Text nodes between tags — we only touch the pieces that are real prose. */
const TAG_RE = /(<[^>]+>|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->)/g;

/* Attributes that carry user-visible text and should be translated too. */
const ATTRS = ['aria-label', 'alt', 'title', 'placeholder', 'content'];

function loadLanguages() {
  const file = path.join(I18N_DIR, 'languages.json');
  if (!fs.existsSync(file)) return { source: 'en', languages: [{ code: 'en', name: 'English', native: 'English', dir: 'ltr' }] };
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function loadDict(code) {
  // Dictionary file is content/i18n/<dict>.json. A language entry may map a
  // URL code to a differently-named dictionary (e.g. jp -> ja). Fall back to
  // <code>.json for every other language.
  let file = path.join(I18N_DIR, code + '.json');
  try {
    const langs = (loadLanguages().languages || []);
    const hit = langs.find((l) => l.code === code && l.dict);
    if (hit && hit.dict && fs.existsSync(path.join(I18N_DIR, hit.dict + '.json'))) {
      file = path.join(I18N_DIR, hit.dict + '.json');
    }
  } catch (e) { /* keep default */ }
  if (!fs.existsSync(file)) file = path.join(I18N_DIR, 'ja.json');
  if (!fs.existsSync(file)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    // Strip metadata keys (those starting with _).
    const out = {};
    Object.keys(raw).forEach((k) => { if (!k.startsWith('_')) out[k] = raw[k]; });
    return out;
  } catch (e) {
    console.warn('  ! i18n: could not parse ' + code + '.json — ' + e.message);
    return {};
  }
}

/** Escape a string for safe use inside HTML text. */
function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Translate one English string via the dictionary.
 * Tries the exact string first, then a trimmed/normalised version.
 * Returns the original when nothing matches.
 */
function translateString(text, dict, stats) {
  const raw = text;
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  // Language names in the switcher and the "🌐 Lang" button label must stay
  // as they are — never translated.
  if (/^(English|Русский|Español|Français|Deutsch|العربية|日本語|ไทย|한국어)$/.test(trimmed)) return raw;
  if (/^🌐 /.test(trimmed)) return raw;

  // Preserve leading/trailing whitespace so the HTML stays well-formed.
  const lead = raw.slice(0, raw.indexOf(trimmed));
  const tail = raw.slice(raw.indexOf(trimmed) + trimmed.length);

  let hit = dict[trimmed];
  if (hit === undefined) {
    // Normalised lookup: collapse whitespace runs.
    const norm = trimmed.replace(/\s+/g, ' ');
    hit = dict[norm];
  }
  if (hit === undefined) {
    if (stats) stats.missing++;
    return raw;
  }
  if (stats) stats.hits++;
  // Dictionary values are written as ready-to-use HTML: an entry may contain
  // entities such as &amp; on purpose (e.g. "Qualität &amp; Compliance").
  // Escape only bare ampersands / angle brackets so the result stays valid
  // without double-encoding existing entities like "&amp;".
  const safe = String(hit)
    .replace(/&(?![a-zA-Z#][a-zA-Z0-9]*;)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return lead + safe + tail;
}

/**
 * Walk an HTML document and replace text nodes + translatable attributes.
 * Script/style blocks and comments are left untouched.
 */
function translateHtml(html, dict, stats) {
  const parts = html.split(TAG_RE);
  const out = [];

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;

    if (part[0] === '<') {
      // It's a tag / comment / script / style block.
      if (part.startsWith('<!--') || part.startsWith('<script') || part.startsWith('<style')) {
        out.push(part);
        continue;
      }
      // Translate attributes inside opening tags.
      let tag = part;
      // Match attribute="value" / attribute='value'
      tag = tag.replace(/(\s)(aria-label|alt|title|placeholder|content)(=")([^"]*?)(")/g, (m, sp, name, eq, val, q) => {
        if (!val) return m;
        const translated = translateString(val, dict, null);
        return sp + name + eq + translated + q;
      });
      out.push(tag);
    } else {
      // Text node.
      out.push(translateString(part, dict, stats));
    }
  }

  return out.join('');
}

/** Normalise a page path: "index.html" at any level becomes "" / "<lang>/",
 *  and every other page drops its ".html" suffix because Cloudflare 307s the
 *  old form to the clean URL. */
function cleanPath(code, pagePath, source) {
  let p = pagePath === 'index.html' ? '' : pagePath.replace(/\.html$/, '');
  if (code === source) return p;
  return code + '/' + p;
}

/** Build the <link rel="alternate" hreflang> block for a given page path. */
function hreflangLinks(siteUrl, pagePath, languages, source) {
  const base = siteUrl.replace(/\/$/, '');
  const src = source || 'en';
  const lines = [];
  languages.forEach((l) => {
    const href = base + '/' + cleanPath(l.code, pagePath, src);
    // hreflang uses the language subtag: code is the URL folder, hreflang is
    // the ISO 639 language tag where it differs (e.g. URL /jp/ -> hreflang ja).
    const hreflang = l.hreflang || l.code;
    lines.push('<link rel="alternate" hreflang="' + hreflang + '" href="' + href + '">');
  });
  // x-default points at English.
  lines.push('<link rel="alternate" hreflang="x-default" href="' + base + '/' + cleanPath(src, pagePath, src) + '">');
  return lines.join('\n');
}

/** Build a small language switcher menu for the header. */
function languageSwitcher(siteUrl, pagePath, languages, current, source) {
  const base = siteUrl.replace(/\/$/, '');
  const src = source || 'en';
  const items = languages.map((l) => {
    const href = base + '/' + cleanPath(l.code, pagePath, src);
    const active = l.code === current ? ' aria-current="true"' : '';
    return '<li><a href="' + href + '"' + active + '>' + l.native + '</a></li>';
  }).join('\n        ');
  return (
    '<div class="lang-switch" aria-label="Language">\n' +
    '      <button type="button" class="lang-switch__toggle" aria-haspopup="true" aria-expanded="false">' +
    '🌐 ' + (languages.find((l) => l.code === current) || { native: 'English' }).native + '</button>\n' +
    '      <ul class="lang-switch__menu">\n        ' + items + '\n      </ul>\n' +
    '    </div>'
  );
}

module.exports = {
  loadLanguages,
  loadDict,
  translateHtml,
  translateString,
  hreflangLinks,
  languageSwitcher,
  escHtml,
  I18N_DIR
};
