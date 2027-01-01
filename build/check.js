#!/usr/bin/env node
/* ==========================================================================
   YADA — post-build site check

   Verifies the generated dist/ folder: broken links, missing images, missing
   anchors, duplicate ids, SEO fields, structured data, sitemap coverage.

   Usage:  npm run check
   ========================================================================== */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const problems = [];
const warnings = [];

function fail(msg) { problems.push(msg); }
function warn(msg) { warnings.push(msg); }

/* ---------- collect files ---------- */

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

if (!fs.existsSync(DIST)) {
  console.error('dist/ not found — run "npm run build" first.');
  process.exit(1);
}

const allFiles = walk(DIST, []);
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));

/* ---------- tiny HTML helpers ---------- */

function attrs(tag) {
  const map = {};
  const re = /([a-zA-Z-]+)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(tag))) map[m[1].toLowerCase()] = m[2];
  return map;
}

function tagsOf(html, name) {
  const out = [];
  const re = new RegExp('<' + name + '\\b[^>]*>', 'gi');
  let m;
  while ((m = re.exec(html))) out.push(m[0]);
  return out;
}

function textBetween(html, open, close) {
  const a = html.indexOf(open);
  if (a === -1) return null;
  const b = html.indexOf(close, a + open.length);
  if (b === -1) return null;
  return html.slice(a + open.length, b);
}

/* ---------- per-file checks ---------- */

const pageData = {};

for (const file of htmlFiles) {
  const rel = path.relative(DIST, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);
  pageData[rel] = { html, dir };

  // The admin page is an application shell, not a content page.
  if (rel.startsWith('admin/')) continue;

  /* --- title & description --- */
  const title = textBetween(html, '<title>', '</title>');
  if (!title || !title.trim()) fail(rel + ': missing <title>');
  else if (title.trim().length > 65) warn(rel + ': title is ' + title.trim().length + ' chars (aim for ≤60)');
  else if (title.trim().length < 20) warn(rel + ': title is only ' + title.trim().length + ' chars');

  const descMatch = html.match(/<meta name="description" content="([^"]*)"/);
  if (!descMatch) fail(rel + ': missing meta description');
  else if (!rel.startsWith('admin/')) {
    const len = descMatch[1].length;
    if (len > 170) warn(rel + ': description is ' + len + ' chars (aim for ≤160)');
    if (len < 60) warn(rel + ': description is only ' + len + ' chars');
  }

  /* --- canonical --- */
  if (!/<link rel="canonical" href="https?:\/\//.test(html)) fail(rel + ': missing canonical link');

  /* --- Open Graph --- */
  ['og:title', 'og:description', 'og:url', 'og:image'].forEach((key) => {
    if (!html.includes('property="' + key + '"')) fail(rel + ': missing ' + key);
  });

  /* --- one H1 only --- */
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s === 0) fail(rel + ': no <h1>');
  if (h1s > 1) fail(rel + ': ' + h1s + ' <h1> elements (should be exactly 1)');

  /* --- images --- */
  tagsOf(html, 'img').forEach((tag) => {
    const a = attrs(tag);
    if (!a.src) { fail(rel + ': <img> without src'); return; }
    if (!a.alt) fail(rel + ': <img src="' + a.src + '"> without alt text');
    if (a.src.startsWith('data:') || /^https?:/.test(a.src)) return;
    // Root-relative srcs (/assets/img/x) resolve against the site root (DIST),
    // not against the page's own folder.
    const srcPath = a.src.split('?')[0];
    const target = srcPath.startsWith('/') ? path.resolve(DIST, '.' + srcPath) : path.resolve(dir, srcPath);
    if (!fs.existsSync(target)) fail(rel + ': broken image -> ' + a.src);
    if (!a.width || !a.height) warn(rel + ': <img src="' + a.src + '"> without width/height (causes layout shift)');
    // Above-the-fold images (header logo, hero, cover) must NOT be lazy-loaded.
    const aboveFold = /brand__logo/.test(tag) && !/logo-white/.test(a.src);
    if (!a.loading && !aboveFold && !/fetchpriority/.test(tag)) {
      warn(rel + ': <img src="' + a.src + '"> without loading="lazy"');
    }
  });

  /* --- links --- */
  tagsOf(html, 'a').forEach((tag) => {
    const a = attrs(tag);
    const href = a.href;
    if (!href) { fail(rel + ': <a> without href'); return; }
    if (/^(mailto:|tel:|javascript:|#)/.test(href)) {
      if (href === '#') warn(rel + ': <a href="#"> is a dead link');
      return;
    }
    if (/^https?:/.test(href)) {
      if (!/rel="[^"]*noopener/.test(tag) && a.target === '_blank') {
        fail(rel + ': external link with target="_blank" but no rel="noopener": ' + href);
      }
      return;
    }
    // internal
    const [filePart, hash] = href.split('#');
    // Root-relative links (/de/landing/...) resolve from the site root (dist), not the page dir.
    let target = filePart.startsWith('/') ? path.resolve(DIST, '.' + filePart) : path.resolve(dir, filePart);
    // Clean URLs (Cloudflare serves /products for products.html): a link without an
    // extension may point at <path>.html or <path>/index.html.
    if (!fs.existsSync(target) && !/\.[a-z0-9]+$/i.test(filePart)) {
      if (fs.existsSync(target + '.html')) target = target + '.html';
      else if (fs.existsSync(path.join(target, 'index.html'))) target = path.join(target, 'index.html');
    }
    if (!fs.existsSync(target)) {
      fail(rel + ': broken link -> ' + href);
      return;
    }
    if (hash) {
      const targetRel = path.relative(DIST, target).replace(/\\/g, '/');
      const targetHtml = pageData[targetRel]
        ? pageData[targetRel].html
        : (fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '');
      if (!targetHtml.includes('id="' + hash + '"')) {
        fail(rel + ': anchor not found -> ' + href);
      }
    }
  });

  /* --- duplicate ids --- */
  const ids = [];
  const idRe = /\sid="([^"]+)"/g;
  let m;
  while ((m = idRe.exec(html))) ids.push(m[1]);
  const seen = {};
  ids.forEach((id) => {
    if (seen[id]) fail(rel + ': duplicate id "' + id + '"');
    seen[id] = true;
  });

  /* --- JSON-LD parses --- */
  const ldRe = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  while ((m = ldRe.exec(html))) {
    try {
      const parsed = JSON.parse(m[1]);
      if (!parsed['@context']) fail(rel + ': JSON-LD block without @context');
    } catch (err) {
      fail(rel + ': invalid JSON-LD — ' + err.message);
    }
  }

  /* --- external resources should not be fetched at render --- */
  if (/<script[^>]+src="https?:/.test(html) && !rel.startsWith('admin/')) {
    warn(rel + ': loads a script from an external domain');
  }

  /* --- accessibility basics --- */
  if (!/<html lang="/.test(html)) fail(rel + ': <html> without lang attribute');
  if (!html.includes('Skip to main content') && !html.includes('class="skip-link"') && !rel.startsWith('admin/')) {
    warn(rel + ': no skip link');
  }
}

/* ---------- sitemap & robots ---------- */

const sitemapPath = path.join(DIST, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  fail('sitemap.xml missing');
} else {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  // /sitemap.xml is a sitemap index (sitemap-en.xml + one per language). Read
  // the English urlset through it so coverage checks cover the real English URLs.
  let enSitemap = sitemap;
  if (sitemap.includes('<sitemapindex')) {
    const idx = [];
    const ire = /<loc>([^<]+)<\/loc>/g;
    let im;
    while ((im = ire.exec(sitemap))) idx.push(im[1]);
    const enEntry = idx.find((u) => /sitemap-en\.xml$/.test(u));
    if (!enEntry) fail('sitemap.xml: sitemap index has no sitemap-en.xml entry');
    const enFile = path.join(DIST, 'sitemap-en.xml');
    if (!fs.existsSync(enFile)) fail('sitemap-en.xml missing');
    else enSitemap = fs.readFileSync(enFile, 'utf8');
    const expectedCount = 1 + 8; // en + 8 languages
    if (idx.length < 2) fail('sitemap.xml: index should reference English + language sitemaps, got ' + idx.length);
    idx.forEach((u) => {
      const rel = u.replace('https://www.jyyada.com/', '');
      if (!fs.existsSync(path.join(DIST, rel))) fail('sitemap.xml: index entry missing on disk -> ' + rel);
    });
    console.log('  sitemap index: ' + idx.length + ' sitemaps (en + languages)');
  }
  const locs = [];
  const re = /<loc>([^<]+)<\/loc>/g;
  let m;
  while ((m = re.exec(enSitemap))) locs.push(m[1]);

  // The root sitemap.xml lists English pages plus every native landing page
  // (including /<lang>/landing/...). Each language also gets its own
  // /<lang>/sitemap.xml for its non-landing pages (products, blog, ...).
  const langCodes = [];
  try {
    const langs = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'i18n', 'languages.json'), 'utf8')).languages || [];
    langs.forEach((l) => { if (l.code && l.code !== 'en') langCodes.push(l.code); });
  } catch (e) { /* ignore */ }

  // Root sitemap.xml covers: English pages, English landing pages (with
  // xhtml alternates to every language) and all other static pages.
  // Non-English pages (including non-English landing pages) live in
  // /<lang>/sitemap.xml, checked separately below.
  const expected = htmlFiles
    .map((f) => path.relative(DIST, f).replace(/\\/g, '/'))
    .filter((rel) => {
      if (rel === '404.html' || rel.startsWith('admin/')) return false;
      return !langCodes.some((c) => rel.startsWith(c + '/'));
    });

  expected.forEach((rel) => {
    const url = rel === 'index.html' ? '' : rel;
    const noExt = url.replace(/\.html$/, '').replace(/\/index$/, '');
    const match = locs.some((loc) => loc.endsWith('/' + url) || loc.endsWith('/' + noExt) || loc.endsWith('/' + noExt + '/'));
    if (!match) fail('sitemap.xml: missing entry for ' + rel);
  });

  // Per-language sitemaps must exist and list that language's pages.
  langCodes.forEach((code) => {
    const file = path.join(DIST, code, 'sitemap.xml');
    if (!fs.existsSync(file)) { fail(code + '/sitemap.xml missing'); return; }
    const xml = fs.readFileSync(file, 'utf8');
    const y = htmlFiles
      .map((f) => path.relative(DIST, f).replace(/\\/g, '/'))
      .filter((rel) => rel.startsWith(code + '/') && !rel.endsWith('/404.html'));
    y.forEach((rel) => {
      const sub = rel.slice(code.length + 1).replace(/\.html$/, '');
      // The language index is listed as /<code> (the folder URL).
      const want = sub === 'index' ? 'https://www.jyyada.com/' + code : 'https://www.jyyada.com/' + code + '/' + sub;
      const alt = 'https://www.jyyada.com/' + code + '/';
      if (!xml.includes('<loc>' + want + '</loc>') && !xml.includes('<loc>' + alt + '</loc>') && !(sub === 'index' && xml.includes('<loc>' + alt + '</loc>'))) fail(code + '/sitemap.xml: missing entry for ' + rel);
    });
  });
}

if (!fs.existsSync(path.join(DIST, 'robots.txt'))) fail('robots.txt missing');
// Hosted on Cloudflare Workers: security headers and canonical redirects are
// handled in worker.js, so Pages-style _headers / _redirects are not emitted.
if (!fs.existsSync(path.join(DIST, '_headers')) && !fs.existsSync(path.join(ROOT, 'wrangler.jsonc'))) {
  warn('_headers missing (Cloudflare Pages headers not applied)');
}
if (!fs.existsSync(path.join(DIST, '_redirects')) && !fs.existsSync(path.join(ROOT, 'wrangler.jsonc'))) {
  warn('_redirects missing');
}

/* ---------- admin must be excluded from indexing ---------- */

const adminConfig = path.join(DIST, 'admin', 'config.yml');
if (!fs.existsSync(adminConfig)) {
  warn('admin/config.yml not found — the CMS will not load');
} else {
  const cfg = fs.readFileSync(adminConfig, 'utf8');
  if (/YOUR-GITHUB-USER/.test(cfg) || /YOUR-OAUTH-WORKER/.test(cfg)) {
    warn('admin/config.yml still has placeholder values (repo / base_url) — see deploy/oauth-worker.js');
  }
}

/* ---------- report ---------- */

console.log('Checked ' + htmlFiles.length + ' HTML files in dist/');
if (warnings.length) {
  console.log('\nWarnings (' + warnings.length + '):');
  warnings.forEach((w) => console.log('  ! ' + w));
}
if (problems.length) {
  console.log('\nProblems (' + problems.length + '):');
  problems.forEach((p) => console.log('  x ' + p));
  process.exit(1);
}
console.log('\nNo problems found.');
