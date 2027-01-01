#!/usr/bin/env node
/* ==========================================================================
   YADA Oral Care — static site build

   Reads  content/**  (YAML + Markdown, edited from /admin)
   Writes dist/**     (plain static HTML, deploy this folder)

   Usage:  npm run build
   ========================================================================== */
const fs = require('fs');
const path = require('path');

const { ROOT, readYaml, readCollection, readMarkdown } = require('./lib/content');
const pages = require('./lib/pages');
const i18n = require('./lib/i18n');
const landing = require('./lib/landing');

const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(ROOT, 'assets');

/* ---------- helpers ---------- */

function rmrf(target) {
  if (!fs.existsSync(target)) return;
  try {
    fs.rmSync(target, { recursive: true, force: true });
    return;
  } catch (e) {
    // On Windows the dist folder (or a file in it) can be held open by an
    // editor / preview panel; deleting the folder itself then fails with
    // "Some operations were aborted". Fall back to emptying it in place.
  }
  try {
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      const p = path.join(target, entry.name);
      if (entry.isDirectory()) {
        rmrf(p);
        try { fs.rmdirSync(p); } catch (e2) { /* already gone or locked */ }
      } else {
        try { fs.unlinkSync(p); } catch (e2) { /* locked file, overwrite later */ }
      }
    }
  } catch (e) {
    // best effort — subsequent writes will overwrite files anyway
  }
}

function write(rel, content) {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return rel;
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    // Source-image backups stay in the repo, not on the public site.
    if (entry.name === '_originals') continue;
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDir(src, dst);
    } else {
      fs.copyFileSync(src, dst);
    }
  }
}

/* ---------- load content ---------- */

function loadContext() {
  const settings = readYaml('site.yml');
  const home = readYaml('home.yml');
  const faq = readYaml('faq.yml');

  const products = readCollection('products');
  const posts = readCollection('blog');

  const pageFiles = fs.existsSync(path.join(ROOT, 'content', 'pages'))
    ? fs.readdirSync(path.join(ROOT, 'content', 'pages')).filter((f) => f.endsWith('.md'))
    : [];
  const pageMap = {};
  pageFiles.forEach((file) => {
    const page = readMarkdown(path.join('pages', file));
    pageMap[page.data.slug || file.replace(/\.md$/, '')] = page;
  });

  return {
    site: settings.site,
    company: settings.company,
    contact: settings.contact,
    social: settings.social || {},
    map: settings.map,
    home: home,
    faqs: faq.items || [],
    products: products,
    posts: posts,
    pages: pageMap
  };
}

// Standalone special pages (content/special/<folder>/index.html) and the
// directory-style URL path they are served at.
const SPECIAL_DIRS = {
  'implantology-consulting': 'landing/implantology-consulting',
  'implant-restorative-consumables': 'products/implant-restorative-consumables',
};

/* ---------- sitemap ---------- */

/** Normalise any date-ish value to W3C date (YYYY-MM-DD) for sitemap lastmod. */
function formatW3CDate(value) {
  if (!value) return '';
  if (typeof value === 'string') {
    const s = value.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  }
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function buildSitemap(ctx, routes) {
  const base = ctx.site.url.replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const { languages, source } = i18n.loadLanguages();

  const urls = routes
    .filter((r) => !r.noindex)
    .map((r) => {
      // Cloudflare serves clean URLs and 307s *.html, so every <loc> and
      // xhtml:link href must be the suffix-less form.
      const clean = r.path === 'index.html' ? '' : r.path.replace(/\.html$/, '');
      const loc = base + '/' + clean + (r.trailingSlash ? '/' : '');
      // lastmod must be W3C datetime (YYYY-MM-DD). Blog posts carry a JS Date
      // (toString() -> "Wed Sep 16 2026 08:00:00 GMT+0800 ..."), which Google
      // Search Console rejects as "invalid date" — normalise every value here.
      const lastmod = formatW3CDate(r.lastmod) || today;
      const priority = r.priority || (r.path === '' ? '1.0' : '0.8');
      const changefreq = r.changefreq || 'monthly';

      // Declare every language version of this URL (Google + Yandex both read
      // the xhtml:link alternates; x-default points at English).
      let alternates = '';
      if (r.alternates && r.alternates.length) {
        // Landing pages: alternates are the explicitly registered language variants.
        alternates = r.alternates
          .map((a) => '\n    <xhtml:link rel="alternate" hreflang="' + a.hreflang + '" href="' + a.href + '"/>')
          .join('');
        const xd = r.alternates.find((a) => a.xdefault);
        if (xd) alternates += '\n    <xhtml:link rel="alternate" hreflang="x-default" href="' + xd.href + '"/>';
      } else if (languages.length > 1 && !r.trailingSlash) {
        alternates = languages
          .map((l) => {
            const href = base + '/' + (l.code === source ? '' : l.code + '/') + clean;
            return '\n    <xhtml:link rel="alternate" hreflang="' + (l.hreflang || l.code) + '" href="' + href + '"/>';
          })
          .join('') +
          '\n    <xhtml:link rel="alternate" hreflang="x-default" href="' + base + '/' + clean + '"/>';
      }

      return (
        '  <url>\n' +
        '    <loc>' + loc + '</loc>' + alternates + '\n' +
        '    <lastmod>' + lastmod + '</lastmod>\n' +
        '    <changefreq>' + changefreq + '</changefreq>\n' +
        '    <priority>' + priority + '</priority>\n' +
        '  </url>'
      );
    })
    .join('\n');

  const xhtmlNs = languages.length > 1 ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : '';
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' + xhtmlNs + '>\n' +
    urls + '\n' +
    '</urlset>\n'
  );
}

/* ---------- static config files ---------- */

function robotsTxt(ctx) {
  const base = ctx.site.url.replace(/\/$/, '');
  return (
    'User-agent: *\n' +
    'Allow: /\n' +
    'Disallow: /admin/\n' +
    'Disallow: /api/\n' +
    'Disallow: /assets/img/_originals/\n\n' +
    // Clean-param is a Yandex-only extension: Bing Webmaster's robots.txt
    // tester reports it as an error (unknown directive), so it lives in the
    // YandexBot-specific group below instead of the global section.
    'Sitemap: ' + base + '/sitemap.xml\n' +
    '\n# AI crawlers: a plain-markdown map of this site is at /llms.txt\n' +
    '\n# Explicit allowances for international search and AI crawlers\n' +
    'User-agent: QwantBot\nAllow: /\n' +
    'User-agent: coccocbot\nAllow: /\n' +
    'User-agent: SeznamBot\nAllow: /\n' +
    'User-agent: Yeti\nAllow: /\n' +
    'User-agent: Daum\nAllow: /\n' +
    'User-agent: AhrefsBot\nAllow: /\n' +
    'User-agent: GPTBot\nAllow: /\n' +
    'User-agent: OAI-SearchBot\nAllow: /\n' +
    'User-agent: PerplexityBot\nAllow: /\n' +
    'User-agent: ClaudeBot\nAllow: /\n' +
    'User-agent: Google-Extended\nAllow: /\n' +
    'User-agent: CCBot\nAllow: /\n' +
    'User-agent: Applebot\nAllow: /\n' +
    'User-agent: Bingbot\nAllow: /\n' +
    'User-agent: YandexBot\nAllow: /\n' +
    'User-agent: BraveBot\nAllow: /\n' +
    'User-agent: MojeekBot\nAllow: /\n' +
    'User-agent: DuckDuckBot\nAllow: /\n' +
    'User-agent: Yahoo! Slurp\nAllow: /\n' +
    'User-agent: Slurp\nAllow: /\n' +
    'User-agent: NaverBot\nAllow: /\n' +
    'User-agent: Applebot-Extended\nAllow: /\n' +
    'User-agent: Amazonbot\nAllow: /\n'
  );
}

/**
 * llms.txt — a plain-markdown map of the site for AI crawlers and answer
 * engines (llmstxt.org). Built from the same content collections as the
 * pages, so the facts can never drift from what the site says.
 */
function llmsTxt(ctx) {
  const base = ctx.site.url.replace(/\/$/, '');
  const c = ctx.company;
  const lines = [];

  lines.push('# ' + ctx.site.brand_full);
  lines.push('');
  lines.push('> ' + ctx.company.schema_description);
  lines.push('');
  lines.push(
    c.legal_name +
      ' (brand: ' +
      ctx.site.brand +
      ') is a B2B oral care manufacturer and supplier in ' +
      c.city +
      ', ' +
      c.country +
      ', founded in ' +
      c.founded +
      '. It makes private label / OEM / ODM oral care products and its own YADA brand range for retail brands, distributors and dental clinics worldwide.'
  );
  lines.push('');
  lines.push('## Key facts');
  lines.push('');
  lines.push('- Legal name: ' + c.legal_name);
  lines.push('- Brand: ' + ctx.site.brand + ' (YADA Oral Care)');
  lines.push('- Founded: ' + c.founded + ', ' + c.city + ', ' + c.country);
  lines.push('- Business model: private label, OEM/ODM and own-brand wholesale (B2B only)');
  lines.push('- Products: ' + ctx.products.map((p) => p.data.title).join(', '));
  lines.push('- Compliance documentation: CE and RoHS documentation and test reports, available on request');
  lines.push('- Shipping terms: EXW, FOB, CIF and door-to-door');
  lines.push('- Contact: ' + ctx.contact.email + ' · ' + ctx.contact.phone_office + ' (' + ctx.contact.hours + ')');
  lines.push('- Address: ' + ctx.contact.address_full);
  lines.push('');
  lines.push('## Main pages');
  lines.push('');
  lines.push('- [Home](' + base + '/): overview, what we do, product range and manufacturing capabilities');
  lines.push('- [Products](' + base + '/products): all product categories with specifications and packaging options');
  lines.push('- [Quality & Compliance](' + base + '/quality): four-stage quality control, CE and RoHS documentation');
  lines.push('- [About](' + base + '/about): company background, founder and approach');
  lines.push('- [Contact / Request a Quote](' + base + '/contact): enquiry form, sample requests and FAQ');
  lines.push('- [Blog](' + base + '/blog): sourcing guides for importers and brand buyers');
  lines.push('');

  lines.push('## Products');
  lines.push('');
  ctx.products.forEach((p) => {
    lines.push('- [' + p.data.title + '](' + base + '/products/' + p.data.slug + '): ' + ((p.data.h1 || p.data.title) + ' — ' + (p.data.summary || '')).replace(/\s+/g, ' ').trim());
  });
  // Implant restorative consumables line (English-only special pages).
  if (fs.existsSync(path.join(ROOT, 'content', 'special', 'implant-restorative-consumables', 'index.html'))) {
    lines.push('- [Implant Restorative Consumables](' + base + '/products/implant-restorative-consumables/): B2B implant restorative consumables — prosthetic accessories, restorative consumables, guided surgery supplies and digital workflow items. Private label, OEM/ODM and wholesale; clinics and distributors only.');
    lines.push('- [Implantology consumables — programme overview](' + base + '/landing/implantology-consulting/): what YADA supplies in implant restorative consumables, target buyers, scope statement and buyer questions.');
  }
  lines.push('');
  lines.push('### Product specifications (key facts)');
  lines.push('');
  ctx.products.forEach((p) => {
    const specs = (p.data.specs || []).map((sp) => sp.label + ': ' + sp.value).join('; ');
    if (specs) lines.push('- ' + p.data.title + ' — ' + specs);
  });
  lines.push('');

  lines.push('## Blog (sourcing guides)');
  lines.push('');
  ctx.posts.forEach((p) => {
    lines.push('- [' + p.data.title + '](' + base + '/blog/' + p.data.slug + '): ' + (p.data.seo_description || p.data.summary || '').replace(/\s+/g, ' ').trim());
  });
  lines.push('');

  // Country / language landing pages (natively written, not translated clones).
  try {
    const lp = require('./lib/landing').readLanding();
    if (lp.length) {
      lines.push('## Country landing pages');
      lines.push('');
      lp.forEach((p) => {
        const lang = p.data.lang || 'en';
        const up = require('./lib/landing').landingUrlPath(p);
        lines.push('- [' + (p.data.h1 || p.data.title) + '](' + base + '/' + up + ') (' + lang + '): ' + (p.data.description || '').replace(/\s+/g, ' ').trim());
      });
      lines.push('');
    }
  } catch (e) { /* ignore */ }

  if (ctx.faqs && ctx.faqs.length) {
    lines.push('## FAQ');
    lines.push('');
    ctx.faqs.forEach((f) => {
      lines.push('- Q: ' + f.q);
      lines.push('  A: ' + f.a);
    });
    lines.push('');
  }

  const prodFaqs = [];
  ctx.products.forEach((p) => {
    (p.data.faqs || []).forEach((f) => prodFaqs.push({ product: p.data.title, q: f.q, a: f.a }));
  });
  if (prodFaqs.length) {
    lines.push('### Product FAQ');
    lines.push('');
    prodFaqs.forEach((f) => {
      lines.push('- [' + f.product + '] Q: ' + f.q);
      lines.push('  A: ' + f.a);
    });
    lines.push('');
  }

  lines.push('## Languages');
  lines.push('');
  lines.push('This site is English at the root, with translated versions for Russian, Spanish, French, German, Arabic, Japanese, Thai and Korean.');
  lines.push('Alternate-language versions are served under /ru/, /es/, /fr/, /de/, /ar/, /jp/, /th/ and /ko/ (for example ' + base + '/ru/products).');
  lines.push('');

  lines.push('## Optional');
  lines.push('');
  lines.push('- [Full site text for AI (llms-full.txt)](' + base + '/llms-full.txt)');
  lines.push('- [Sitemap](' + base + '/sitemap.xml)');
  lines.push('- [Privacy Policy](' + base + '/privacy)');
  lines.push('- [Terms of Use](' + base + '/terms)');
  lines.push('');

  return lines.join('\n');
}

/**
 * llms-full.txt — full plain-text bundle for AI answer engines.
 */
function llmsFullTxt(ctx) {
  const base = ctx.site.url.replace(/\/$/, '');
  const c = ctx.company;
  const lines = [];
  lines.push('# ' + ctx.site.brand_full + ' — full site content');
  lines.push('');
  lines.push('> ' + ctx.company.schema_description);
  lines.push('');
  lines.push('Legal name: ' + c.legal_name);
  lines.push('Brand: ' + ctx.site.brand + ' (YADA Oral Care)');
  lines.push('Founded: ' + c.founded + ', ' + c.city + ', ' + c.country);
  lines.push('Business model: private label, OEM/ODM and own-brand wholesale (B2B only)');
  lines.push('Contact: ' + ctx.contact.email + ' · ' + ctx.contact.phone_office + ' · ' + ctx.contact.phone_mobile);
  lines.push('Address: ' + ctx.contact.address_full);
  lines.push('Compliance documentation: CE and RoHS documentation and test reports available on request');
  lines.push('Shipping terms: EXW, FOB, CIF and door-to-door');
  lines.push('');
  lines.push('## Product pages');
  lines.push('');
  ctx.products.forEach((p) => {
    lines.push('### ' + p.data.title + ' — ' + (p.data.h1 || p.data.title));
    lines.push('URL: ' + base + '/products/' + p.data.slug);
    lines.push('Summary: ' + (p.data.summary || ''));
    lines.push('Intro: ' + (p.data.intro || ''));
    if (p.data.specs && p.data.specs.length) {
      lines.push('Specifications:');
      p.data.specs.forEach((sp) => lines.push('- ' + sp.label + ': ' + sp.value));
    }
    if (p.data.customisation && p.data.customisation.length) {
      lines.push('Customisation: ' + p.data.customisation.join(', '));
    }
    if (p.data.highlights && p.data.highlights.length) {
      lines.push('Highlights: ' + p.data.highlights.join(' | '));
    }
    if (p.data.faqs && p.data.faqs.length) {
      lines.push('FAQ:');
      p.data.faqs.forEach((f) => { lines.push('- Q: ' + f.q); lines.push('  A: ' + f.a); });
    }
    lines.push('');
  });
  lines.push('## Blog (sourcing guides)');
  lines.push('');
  ctx.posts.forEach((p) => {
    lines.push('### ' + p.data.title);
    lines.push('URL: ' + base + '/blog/' + p.data.slug);
    lines.push('Description: ' + (p.data.seo_description || ''));
    lines.push((p.body || '').replace(/\n{3,}/g, '\n\n').trim());
    lines.push('');
  });
  if (ctx.faqs && ctx.faqs.length) {
    lines.push('## General FAQ');
    lines.push('');
    ctx.faqs.forEach((f) => { lines.push('- Q: ' + f.q); lines.push('  A: ' + f.a); });
    lines.push('');
  }
  lines.push('## Languages');
  lines.push('');
  lines.push('Translated versions: /ru/, /es/, /fr/, /de/, /ar/, /jp/, /th/, /ko/ — e.g. ' + base + '/jp/products. Root is English.');
  lines.push('');
  return lines.join('\n');
}

function webmanifest(ctx) {
  return JSON.stringify(
    {
      name: ctx.site.brand_full,
      short_name: ctx.site.brand,
      description: ctx.company.short_description,
      start_url: '/',
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: ctx.site.theme_color,
      icons: [
        { src: '/assets/img/logo-mark.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/assets/apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' }
      ]
    },
    null,
    2
  ) + '\n';
}

/* Cloudflare Pages: _headers (replaces the old Apache .htaccess) */
function headersFile() {
  return (
    '/*\n' +
    '  X-Content-Type-Options: nosniff\n' +
    '  X-Frame-Options: SAMEORIGIN\n' +
    '  Referrer-Policy: strict-origin-when-cross-origin\n' +
    '  Permissions-Policy: geolocation=(), microphone=(), camera=()\n\n' +
    '/assets/*\n' +
    '  Cache-Control: public, max-age=31536000, immutable\n\n' +
    '/*.html\n' +
    '  Cache-Control: public, max-age=0, must-revalidate\n\n' +
    '/admin/*\n' +
    '  X-Robots-Tag: noindex, nofollow\n' +
    '  Cache-Control: no-store\n'
  );
}

/* Cloudflare Pages: _redirects (replaces the old Apache rewrite rules) */
function redirectsFile() {
  return (
    '# Canonical host: force www\n' +
    'http://jyyada.com/*  https://www.jyyada.com/:splat  301\n' +
    'https://jyyada.com/*  https://www.jyyada.com/:splat  301\n\n' +
    '# Legacy anchor URLs from the previous single-page product list\n' +
    '/products.html#dental-floss       /products/dental-floss.html       301\n' +
    '/products.html#floss-picks        /products/floss-picks.html        301\n' +
    '/products.html#interdental-brushes /products/interdental-brushes.html 301\n' +
    '/products.html#whitening-strips   /products/whitening-strips.html   301\n' +
    '/products.html#toothbrushes       /products/toothbrushes.html       301\n' +
    '/products.html#mouthwash          /products/mouthwash.html          301\n' +
    '/products.html#clinic-consumables /products/clinic-consumables.html 301\n'
  );
}

/* ---------- build ---------- */

function build() {
  const started = Date.now();
  const ctx = loadContext();

  if (!ctx.products.length) throw new Error('No products found in content/products');
  if (!ctx.posts.length) throw new Error('No posts found in content/blog');

  rmrf(DIST);
  fs.mkdirSync(DIST, { recursive: true });

  const routes = [];
  const written = [];

  // Static pages
  written.push(write('index.html', pages.home(ctx)));
  routes.push({ path: '', priority: '1.0', changefreq: 'weekly' });

  written.push(write('products.html', pages.productsIndex(ctx)));
  routes.push({ path: 'products.html', priority: '0.9', changefreq: 'weekly' });

  written.push(write('quality.html', pages.quality(ctx)));
  routes.push({ path: 'quality.html', priority: '0.8' });

  written.push(write('about.html', pages.about(ctx)));
  routes.push({ path: 'about.html', priority: '0.7' });

  written.push(write('blog.html', pages.blogIndex(ctx)));
  routes.push({ path: 'blog.html', priority: '0.8', changefreq: 'weekly' });

  written.push(write('contact.html', pages.contact(ctx)));
  routes.push({ path: 'contact.html', priority: '0.9' });

  written.push(write('privacy.html', pages.legalPage(ctx, 'privacy', '')));
  routes.push({ path: 'privacy.html', priority: '0.3', changefreq: 'yearly' });

  written.push(write('terms.html', pages.legalPage(ctx, 'terms', '')));
  routes.push({ path: 'terms.html', priority: '0.3', changefreq: 'yearly' });

  written.push(write('404.html', pages.notFound(ctx)));
  routes.push({ path: '404.html', noindex: true });

  // Product detail pages
  ctx.products.forEach((product) => {
    written.push(write('products/' + product.data.slug + '.html', pages.productDetail(ctx, product)));
    routes.push({ path: 'products/' + product.data.slug, priority: '0.8', changefreq: 'monthly' });
  });

  // Blog posts
  ctx.posts.forEach((post, i) => {
    written.push(write('blog/' + post.data.slug + '.html', pages.blogPost(ctx, post, i)));
    routes.push({
      path: 'blog/' + post.data.slug,
      priority: '0.7',
      lastmod: post.data.date,
      changefreq: 'yearly'
    });
  });

  // Country x category landing pages (content/landing/*.md).
  // Each landing page is written natively in its own language under its
  // language folder (English at /landing/, others at /<lang>/landing/).
  const landingPages = landing.readLanding();
  landingPages.forEach((lp) => {
    const d = lp.data;
    const lang = d.lang || 'en';
    const urlPath = landing.landingUrlPath(lp); // e.g. "de/landing/zahnseide-private-label"
    const rel = urlPath + '.html';
    const html = landing.finalizeLanding(ctx, landingPages, lp, landing.renderLanding(ctx, lp, urlPath));
    written.push(write(rel, html));
    // Non-English landings are listed in their own /<lang>/sitemap.xml (they
    // are still linked as xhtml alternates from the English entry).
    if (lang === 'en') {
      routes.push({ path: urlPath, priority: '0.8', changefreq: 'monthly', alternates: landingAlternatesFor(landingPages, lp) });
    }
  });

  // Standalone special pages (content/special/<folder>/index.html) — e.g.
  // implant restorative consumables, delivered as self-contained HTML pages
  // served at directory URLs (/<folder>/). Copied verbatim; excluded from the
  // language clone so they are not machine-translated.
  const specialIndex = [];
  (function copySpecial() {
    const dir = path.join(ROOT, 'content', 'special');
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      const src = path.join(dir, name, 'index.html');
      if (!fs.existsSync(src)) continue;
      const html = fs.readFileSync(src, 'utf8');
      // URL path: folder name under landing/ or products/ is encoded in the
      // folder name pattern below; default is /<name>/ at site root.
      const urlDir = SPECIAL_DIRS[name] || name;
      const rel = urlDir + '/index.html';
      written.push(write(rel, html));
      routes.push({ path: urlDir, priority: '0.8', changefreq: 'monthly', lastmod: '2027-01-01', trailingSlash: true });
      specialIndex.push(rel);
    }
  })();

  // Build hreflang alternates for a landing page from all pages in its group.
  function landingAlternatesFor(allPages, page) {
    const group = page.data.hreflang_group || page.data.slug;
    const members = allPages.filter((p) => (p.data.hreflang_group || p.data.slug) === group);
    const { languages, source } = i18n.loadLanguages();
    const base = ctx.site.url.replace(/\/$/, '');
    const out = members.map((m) => {
      const lang = m.data.lang || 'en';
      const l = languages.find((x) => x.code === lang) || languages[0];
      const up = landing.landingUrlPath(m);
      return { hreflang: l.hreflang || l.code, href: base + '/' + up, xdefault: lang === source };
    });
    return out;
  }

  // Config files
  written.push(write('sitemap-en.xml', buildSitemap(ctx, routes)));
  written.push(write('robots.txt', robotsTxt(ctx)));
  // IndexNow key: Bing/Yandex/Seznam/Naver read this file at /<key>.txt to
  // trust URL submissions sent to api.indexnow.org (no account needed).
  written.push(write('mu8yehvti75d6kpy6moovoeplp5trtx0.txt', 'mu8yehvti75d6kpy6moovoeplp5trtx0'));
  written.push(write('llms.txt', llmsTxt(ctx)));
  written.push(write('llms-full.txt', llmsFullTxt(ctx)));
  written.push(write('site.webmanifest', webmanifest(ctx)));
  // Pages-only files _headers / _redirects are intentionally NOT emitted:
  // the site is hosted on Cloudflare Workers, where wrangler tries to parse
  // _redirects and fails. Security headers + canonical redirects live in worker.js.

  // Assets
  copyDir(ASSETS, path.join(DIST, 'assets'));

  // Admin (Decap CMS) — copied verbatim so /admin works on the deployed site
  const adminSrc = path.join(ROOT, 'admin');
  if (fs.existsSync(adminSrc)) {
    copyDir(adminSrc, path.join(DIST, 'admin'));
  }

  // Multi-language: clone the finished English site into /<code>/ and translate.
  const langStats = buildLanguages(ctx);

  // (buildLanguages already skips the English /landing/* pages, so no translated clones exist.)
  // 2) write the natively-written landing pages for every non-English language
  landingPages.forEach((lp) => {
    const d = lp.data;
    const lang = d.lang || 'en';
    if (lang === 'en') return;
    const urlPath = landing.landingUrlPath(lp);
    const rel = urlPath + '.html';
    const html = landing.finalizeLanding(ctx, landingPages, lp, landing.renderLanding(ctx, lp, urlPath));
    written.push(write(rel, html));
  });

  // ---- Strip .html from every internal link (site-wide) -----------------
  // Cloudflare serves pages without the .html suffix and 307-redirects the
  // old *.html form. Internal links, canonicals and JSON-LD URLs must use the
  // clean URL so Google never crawls a redirect ("Page with redirect").
  (function cleanHtmlLinks() {
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'assets' && e.name !== 'admin') walk(p); continue; }
        if (!e.name.endsWith('.html')) continue;
        let html = fs.readFileSync(p, 'utf8');
        const before = html;
        // href/src/index.html -> directory URL (relative), keep trailing path
        html = html.replace(/(href=")([^"]*?\/)index\.html((?:#[^"]*)?)(")/g, '$1$2$3$4');
        html = html.replace(/(href=")(index)\.html((?:#[^"]*)?)(")/g, '$1./$3$4');
        // any other *.html link -> drop the suffix
        html = html.replace(/(href|src)="([^"]*?)\.html((?:[?#][^"]*)?)"/g, '$1="$2$3"');
    // Language switchers inserted per page (landing pages) point at absolute
    // canonical URLs that still carried ".html"; strip it there as well.
    html = html.replace(new RegExp('href="(https://www[.]jyyada[.]com/[^"]*?)[.]html"', 'g'), 'href="$1"');
        // absolute site URLs inside JSON-LD (@id, item, url) -> clean URL
        html = html.replace(/https:\/\/www\.jyyada\.com\/([^"\\]*?)\.html(?=["\\])/g, 'https://www.jyyada.com/$1');
        // The web app manifest only exists at the site root: make every
        // manifest link root-absolute so /xx/products and /de/landing/xx
        // (two levels deep) still resolve.
        html = html.replace(/(<link\b[^>]*rel="manifest"[^>]*href=")[^"]*"/g, '$1/site.webmanifest"');
        if (html !== before) fs.writeFileSync(p, html);
      }
    };
    walk(DIST);
  })();

  // Sitemap index: /sitemap.xml lists every sitemap (English + 8 languages).
  // Google Search Console only reports the URLs of the file you submit, so the
  // root file must be an index once the site has per-language sitemaps.
  {
    const sbase = ctx.site.url.replace(/\/$/, '');
    const today = new Date().toISOString().slice(0, 10);
    const { languages, source } = i18n.loadLanguages();
    const list = ['sitemap-en.xml'];
    languages.filter((l) => l.code !== source).forEach((l) => list.push(l.code + '/sitemap.xml'));
    const body = list.map((p) => '  <sitemap>\n    <loc>' + sbase + '/' + p + '</loc>\n    <lastmod>' + today + '</lastmod>\n  </sitemap>').join('\n');
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + '\n</sitemapindex>\n';
    fs.writeFileSync(path.join(DIST, 'sitemap.xml'), xml);
  }

  const elapsed = Date.now() - started;
  console.log('Built ' + written.length + ' files + assets in ' + elapsed + ' ms');
  console.log('  products: ' + ctx.products.length);
  console.log('  posts:    ' + ctx.posts.length);
  console.log('  output:   ' + path.relative(ROOT, DIST) + '/');
  if (langStats.length) {
    console.log('  languages:');
    langStats.forEach((s) => {
      console.log('    ' + s.code + ': ' + s.pages + ' pages, ' + s.hits + ' translated strings, ' + s.missing + ' fallback to English');
    });
  }
}

/* ---------- multi-language build ---------- */

/**
 * Clone dist/ into dist/<code>/ for every non-source language and translate
 * the text nodes with content/i18n/<code>.json.
 *
 * Also rewrites, for every page of every language (English included):
 *   - <html lang dir>            (e.g. lang="ar" dir="rtl")
 *   - hreflang alternates        (all 8 languages + x-default)
 *   - <link rel="canonical">     (self-referencing per language)
 *   - og:locale / og:url
 *   - asset and internal links   (relative -> absolute, so /xx/ works)
 *   - the language switcher in the header
 */
function buildLanguages(ctx) {
  const { languages, source } = i18n.loadLanguages();
  const siteUrl = ctx.site.url.replace(/\/$/, '');
  const extra = languages.filter((l) => l.code !== source);
  const stats = [];

  if (!extra.length) return stats;

  // Collect the English HTML files once.
  const allPages = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'assets' || e.name === 'admin') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.html')) allPages.push(path.relative(DIST, p).replace(/\\/g, '/'));
    }
  })(DIST);

  // Pages that should NOT be duplicated/translated (admin, 404 is fine to keep).
  // Landing pages are written natively in their own language later; never clone
  // the English /landing/* pages into /<lang>/landing/.
  // Special standalone pages (content/special) are English-only: never clone.
  const specialRels = new Set(Object.values(SPECIAL_DIRS).map((d) => d + '/index.html'));
  const pageList = allPages.filter((p) => !p.startsWith('admin/') && !p.startsWith('landing/') && !p.includes('/landing/') && !specialRels.has(p));

  // Rewrite a page for a target language. `code` is the language code.
  function localize(html, pagePath, code) {
    const isSource = code === source;
    const lang = languages.find((l) => l.code === code);
    const dict = isSource ? {} : i18n.loadDict(code);
    const st = { hits: 0, missing: 0 };

    let out = isSource ? html : i18n.translateHtml(html, dict, st);

    // English-only blocks (implant line links on the quality page) are removed
    // from every translated clone: those pages are English-only.
    if (!isSource) {
      out = out.replace(/<!--IMPLANT-EN-ONLY-->[\s\S]*?<!--\/IMPLANT-EN-ONLY-->\s*/g, '');
    }

    // <html lang="en"> -> <html lang="ru" dir="ltr">
    // html lang uses the BCP-47 language tag (e.g. /jp/ -> lang="ja"), not the
    // URL folder code.
    out = out.replace(/<html lang="[^"]*">/, '<html lang="' + (lang.hreflang || code) + '" dir="' + (lang.dir || 'ltr') + '">');

    const canonicalPath = pagePath === 'index.html' ? '' : pagePath.replace(/\.html$/, '');
    const canonical = siteUrl + '/' + (isSource ? '' : code + '/') + canonicalPath;
    // canonical: self-referencing per language
    out = out.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + canonical + '">');
    // og:url / og:locale
    out = out.replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + canonical + '">');
    out = out.replace(/<meta property="og:locale" content="[^"]*">/, '<meta property="og:locale" content="' + (lang.ogLocale || code + '_' + code.toUpperCase()) + '">');
    // content-language
    out = out.replace(/<meta http-equiv="content-language" content="[^"]*">/, '<meta http-equiv="content-language" content="' + code + '">');

    // hreflang: drop the old single-language lines then add the full set.
    out = out.replace(/\n?<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
    const altLinks = i18n.hreflangLinks(siteUrl, pagePath, languages, source);
    out = out.replace('</head>', altLinks + '\n</head>');

    // Asset paths: in /xx/ pages the relative `assets/...` would resolve to
    // /xx/assets/... which does not exist. Rewrite to the site-root-relative
    // form (works at any depth: /de/x.html and /de/products/x.html).
    if (!isSource) {
      out = out.replace(/(\s(?:src|href)=")(?!https?:|\/\/|\/|#|mailto:|tel:)([^"]*)"/g, (m, pre, val) => {
        if (/^assets\//.test(val) || /^site\.webmanifest/.test(val)) return pre + '/' + val + '"';
        if (/^\.\.\/assets\//.test(val)) return pre + '/' + val.replace(/^\.\.\//, '') + '"';
        return m;
      });
      out = out.replace(/(\s(?:src|href)=")\.\.\/(?=(?:en|de|fr|es|ru|ar|jp|th|ko|it|landing)\/)/g, '$1/');
    } else {
      // English sub-pages (products/x.html, blog/x.html) are later cloned into
      // /<lang>/... where a bare `assets/...` would resolve to /<lang>/assets.
      // Make the English copy use the same root-relative form.
      if (pagePath.includes('/')) {
        out = out.replace(/(\s(?:src|href)=")(?!https?:|\/\/|\/|#|mailto:|tel:)([^"]*)"/g, (m, pre, val) => {
          if (pagePath.startsWith('admin/')) return m;
          if (/^assets\//.test(val) || /^site\.webmanifest/.test(val)) return pre + '/' + val + '"';
          return m;
        });
      }
    }

    // Shared header/footer accessibility labels (not in the page dictionaries):
    // translate the nav aria-labels for non-source languages so screen-reader
    // text on /<lang>/ pages matches the page language.
    if (!isSource) {
      try {
        const lb = landing.chromeLabels(code);
        if (lb) {
          out = out.replace(/(<nav class="nav" id="primary-nav" aria-label=")[^"]*(")/, '$1' + lb.primarynav + '$2');
          out = out.replace(/(<button class="nav-toggle"[^>]*aria-label=")[^"]*(")/, '$1' + lb.toggle + '$2');
          out = out.replace(/(<a class="skip-link" href="#main">)[^<]*?<\/a>/, '$1' + lb.skip + '</a>');
          out = out.replace(/(data-cookie role="region" aria-label=")[^"]*(")/, '$1' + lb.cookieNotice + '$2');
        }
      } catch (e) { /* ignore */ }
    }

    // Language switcher: insert before the header CTA block.
    const switcher = i18n.languageSwitcher(siteUrl, pagePath, languages, code, source);
    out = out.replace(/<div class="header-cta">/, '<div class="lang-switch-wrap">' + switcher + '</div>\n    <div class="header-cta">');

    return { html: out, hits: st.hits, missing: st.missing };
  }

  // Optional per-language path-based metadata overrides for pages whose titles
  // are generated (products, blog posts): content/i18n/meta-paths-<code>.json
  // Format: { "products/dental-floss.html": { "title": "...", "description": "..." } }
  const pathMeta = {};
  try {
    const metaPathsPath0 = path.join(ROOT, 'content', 'i18n', 'meta-paths.json');
    if (fs.existsSync(metaPathsPath0)) {
      const allMetaPaths = JSON.parse(fs.readFileSync(metaPathsPath0, 'utf8'));
      extra.forEach((lang) => {
        if (allMetaPaths[lang.code] && Object.keys(allMetaPaths[lang.code]).length) pathMeta[lang.code] = allMetaPaths[lang.code];
      });
    }
  } catch (e) { /* ignore */ }
  extra.forEach((lang) => {
    try {
      const p = path.join(ROOT, 'content', 'i18n', 'meta-paths-' + lang.code + '.json');
      if (fs.existsSync(p)) pathMeta[lang.code] = JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch (e) { /* ignore */ }
  });

  // Cache-busting for /assets/img/*: Cloudflare serves images with
  // `Cache-Control: public, max-age=31536000, immutable`, so replacing an
  // image without changing its URL leaves old copies in browsers. Append
  // ?v=<file mtime> to every reference to an existing image file.
  const imgVer = {};
  const imgDir = path.join(ROOT, 'assets', 'img');
  try {
    fs.readdirSync(imgDir).forEach((f) => {
      try { imgVer[f] = String(fs.statSync(path.join(imgDir, f)).mtimeMs).slice(-9); } catch (e) {}
    });
  } catch (e) {}
  const addImgVersion = (html) => {
    // [prefix][optional dir]assets/img/<file>[?query]  -> ...?v=<mtime>
    // The dir group keeps its trailing slash (/assets/..., ../../assets/..., assets/...),
    // so root-relative and relative references are both preserved.
    return html.replace(/(["'(])((?:[^"'()\s]*?\/)?)assets\/img\/([A-Za-z0-9._-]+?\.(?:jpg|jpeg|png|webp|gif))(?:\?[^"'()<> ]*)?(["')])/g, (m, pre, dirPart, file, post) => {
      const ver = imgVer[file];
      if (!ver) return m;
      return pre + dirPart + 'assets/img/' + file + '?v=' + ver + post;
    });
  };

  // Which language a landing href belongs to. Paths are like
  // ../landing/x.html (English) or ../fr/landing/x.html (French); the
  // localize() step strips the leading ../ for /<lang>/ pages.
  const landingLangFromHref = (href) => {
    const m = /(?:^|\/)(en|de|fr|es|ru|ar|jp|th|ko|it)\/landing\//.exec(href);
    if (m) return m[1];
    if (/(?:^|\/)landing\//.test(href)) return source;
    return null;
  };

  // Patch the English pages in place (hreflang + lang/dir + switcher) and
  // write the translated copies for every other language.
  pageList.forEach((rel) => {
    const file = path.join(DIST, rel);
    const enHtml = fs.readFileSync(file, 'utf8');

    const en = localize(enHtml, rel, source);
    en.html = addImgVersion(en.html);
    fs.writeFileSync(file, en.html);

    extra.forEach((lang) => {
      const pathMetaForThis = pathMeta[lang.code] || {};
      let r = localize(enHtml, rel, lang.code);
      // --- Per-language SEO metadata override (title / description / og / twitter) ---
      try {
        const metaIndex = path.join(ROOT, 'content', 'i18n', 'meta.json');
        const metaPathsPath = path.join(ROOT, 'content', 'i18n', 'meta-paths.json');
        const metaAll = fs.existsSync(metaIndex) ? (JSON.parse(fs.readFileSync(metaIndex, 'utf8'))[lang.code] || {}) : {};
        const metaJsonAll = fs.existsSync(metaPathsPath) ? (JSON.parse(fs.readFileSync(metaPathsPath, 'utf8'))[lang.code] || {}) : {};
        // per-language file (content/i18n/meta-paths-<code>.json) overrides meta-paths.json
        const metaPathAll = Object.assign({}, metaJsonAll, pathMetaForThis);
        const meta = Object.assign({}, metaAll, metaPathAll[rel] ? { ['__path']: metaPathAll[rel] } : {});
        {
          const enTitle = (/<title>([\s\S]*?)<\/title>/.exec(enHtml) || [])[1] || '';
          const enDesc = (/<meta name="description" content="([^"]*)"/.exec(enHtml) || [])[1] || '';
          const unesc = (x) => String(x).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
          const enT = unesc(enTitle.trim());
          const enD = unesc(enDesc.trim());
          if (meta['title::' + enT]) {
            const nt = meta['title::' + enT];
            r.html = r.html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + nt.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</title>');
            r.html = r.html.replace(/(<meta property="og:title" content=")[^"]*(")/g, '$1' + nt.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
            r.html = r.html.replace(/(<meta name="twitter:title" content=")[^"]*(")/g, '$1' + nt.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
          } else if (metaPathAll && metaPathAll[rel] && metaPathAll[rel].title) {
            const nt = metaPathAll[rel].title;
            r.html = r.html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + nt.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</title>');
            r.html = r.html.replace(/(<meta property="og:title" content=")[^"]*(")/g, '$1' + nt.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
            r.html = r.html.replace(/(<meta name="twitter:title" content=")[^"]*(")/g, '$1' + nt.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
          }
          if (meta['desc::' + enD]) {
            const nd = meta['desc::' + enD];
            r.html = r.html.replace(/(<meta name="description" content=")[^"]*(")/, '$1' + nd.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
            r.html = r.html.replace(/(<meta property="og:description" content=")[^"]*(")/g, '$1' + nd.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
            r.html = r.html.replace(/(<meta name="twitter:description" content=")[^"]*(")/g, '$1' + nd.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
          } else if (metaPathAll && metaPathAll[rel] && metaPathAll[rel].description) {
            const nd = metaPathAll[rel].description;
            r.html = r.html.replace(/(<meta name="description" content=")[^"]*(")/, '$1' + nd.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
            r.html = r.html.replace(/(<meta property="og:description" content=")[^"]*(")/g, '$1' + nd.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
            r.html = r.html.replace(/(<meta name="twitter:description" content=")[^"]*(")/g, '$1' + nd.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '$2');
          }
        }
      } catch (e) { /* ignore metadata errors */ }
      // --- Per-language H1 override (from meta-paths.json "h1" field) ---
      try {
        const metaPathsPath2 = path.join(ROOT, 'content', 'i18n', 'meta-paths.json');
        if (fs.existsSync(metaPathsPath2)) {
          const mp2 = JSON.parse(fs.readFileSync(metaPathsPath2, 'utf8'))[lang.code] || {};
          const h1Override = mp2[rel] && mp2[rel].h1;
          if (h1Override) {
            r.html = r.html.replace(/<h1>[\s\S]*?<\/h1>/, '<h1>' + h1Override.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</h1>');
          }
        }
      } catch (e) { /* ignore h1 override errors */ }
      r.html = addImgVersion(r.html);
      // Belt and braces: roots were localised to /assets/..., but if any step
      // reintroduced a bare relative assets/ reference, root-prefix it again.
      r.html = r.html.replace(/(\s(?:src|href)=")(?!https?:|\/\/|\/|#|mailto:|tel:)(?:assets\/|site\.webmanifest)/g, '$1/');
      // Local buying guides block: show only the cards written in this
      // language. The block is built from the shared English HTML, which lists
      // every language's landing page; a /de/ product page must not advertise
      // ar/fr/jp/ko/... guides. Cards are <a class="card card--link" href="...">.
      if (rel.startsWith('products/')) {
        r.html = r.html.replace(/<a class="card card--link" href="((?:\.\.\/)?[^"]+)"[\s\S]*?<\/a>/g, (m, href) => {
          const hrefLang = landingLangFromHref(href);
          if (!hrefLang) return m;
          return hrefLang === lang.code ? m : '';
        });
      }
      // Home page: swap the shared English "Buying guides" block for the
      // block written in this language (native landing cards + localized
      // heading), built by landing.guideSection().
      if (rel === 'index.html') {
        const localeBlock = landing.guideSection ? landing.guideSection(lang.code) : '';
        if (localeBlock) {
          r.html = r.html.replace(/<section class="section section--alt" id="buying-guides">[\s\S]*?<\/section>/, () => localeBlock);
        }
      }
      // Share toolbar UI strings: the markup is English, main.js needs the
      // translated sentences for the clipboard status / email subject / title.
      if (rel === 'products.html' || rel === 'index.html') {
        try {
          const dictShare = i18n.loadDict(lang.code) || {};
          const shareTxt = {
            copy: dictShare['Copy link'] || 'Copy link',
            copied: dictShare['Link copied!'] || 'Link copied!',
            copyFail: dictShare['Copy failed — long-press the link to copy it.'] || 'Copy failed — long-press the link to copy it.',
            emailSubject: dictShare['YADA Oral Care'] || 'YADA Oral Care',
            title: dictShare['Share this page'] || 'Share this page',
            close: dictShare['Close'] || 'Close',
            top: dictShare['Back to top'] || 'Back to top'
          };
          const txtScript = '<script>window.yadaShareText=' + JSON.stringify(shareTxt).replace(/</g, '\\u003c') + ';</script>';
          // Replace the English inline object emitted by layout.js (all pages carry one).
          r.html = r.html.replace(/<script>window\.yadaShareText=\{[\s\S]*?\};<\/script>/, () => txtScript);
          if (r.html.indexOf('yadaShareText') === -1) r.html = r.html.replace('</body>', () => txtScript + '\n</body>');
        } catch (e) { /* optional */ }
      }
      const outFile = path.join(DIST, lang.code, rel);
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      fs.writeFileSync(outFile, r.html);
      let s = stats.find((x) => x.code === lang.code);
      if (!s) { s = { code: lang.code, pages: 0, hits: 0, missing: 0 }; stats.push(s); }
      s.pages += 1; s.hits += r.hits; s.missing += r.missing;
    });
  });

  // Per-language sitemap: dist/<code>/sitemap.xml listing that language's URLs.
  extra.forEach((lang) => {
    const base = siteUrl + '/' + lang.code + '/';
    const paths = pageList.filter((p) => p !== '404.html' && !p.startsWith('landing/') && !p.includes('/landing/')).sort();
    const allLandings = landing.readLanding();
    const landingLocs = allLandings
      .filter((lp) => (lp.data.lang || 'en') === lang.code)
      .map((lp) => ({ p: landing.landingUrlPath(lp) + '.html', loc: siteUrl + '/' + landing.landingUrlPath(lp), priority: '0.8' }));
    const urls = paths.map((p) => {
      const clean = p === 'index.html' ? '' : p.replace(/\.html$/, '');
      const loc = base + clean;
      return '  <url>\n    <loc>' + loc + '</loc>\n    <changefreq>monthly</changefreq>\n    <priority>' + (p === 'index.html' ? '1.0' : '0.8') + '</priority>\n  </url>';
    }).join('\n');
    const landingXml = landingLocs.map((l) =>
      '  <url>\n    <loc>' + l.loc + '</loc>\n    <changefreq>monthly</changefreq>\n    <priority>' + l.priority + '</priority>\n  </url>'
    ).join('\n');
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + (urls + (landingXml ? '\n' + landingXml : '')) + '\n</urlset>\n';
    fs.writeFileSync(path.join(DIST, lang.code, 'sitemap.xml'), xml);
  });

  // Sitemap index at /sitemap.xml referencing every language sitemap.
  // (The main English sitemap stays at /sitemap.xml — see below.)
  return stats;
}

build();
