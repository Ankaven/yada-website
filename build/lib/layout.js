/* ==========================================================================
   YADA — shared layout: <head>, header, footer, cookie notice, JSON-LD
   ========================================================================== */
const { esc } = require('./content');

/* ---------- Inline SVG icons (no icon font, no external requests) ---------- */
const ICONS = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v2.6a1.8 1.8 0 0 1-2 1.8 17.8 17.8 0 0 1-7.8-2.8 17.5 17.5 0 0 1-5.4-5.4A17.8 17.8 0 0 1 4 9.3a1.8 1.8 0 0 1 1.8-2h2.6a1.8 1.8 0 0 1 1.8 1.5c.1.9.4 1.7.7 2.5a1.8 1.8 0 0 1-.4 1.9l-1.1 1.1a14.4 14.4 0 0 0 5.4 5.4l1.1-1.1a1.8 1.8 0 0 1 1.9-.4c.8.3 1.6.6 2.5.7a1.8 1.8 0 0 1 1.7 1.9z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 7v6c0 5 3.8 7.6 9 8 5.2-.4 9-3 9-8V7l-9-4z"/><path d="m9 12 2 2 4-4"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v6.3a2 2 0 0 1-.5 1.3L4.6 15.6A3 3 0 0 0 6.9 20.5h10.2a3 3 0 0 0 2.3-4.9l-4.9-6A2 2 0 0 1 14 8.3V2"/><path d="M8.5 2h7M7 15h10"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M8 4v6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h13v8H2zM15 11h4l3 3v2h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.7h2.6l.4-3h-3V8.4c0-.9.3-1.5 1.5-1.5h1.6V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21h3z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.8c0 1.8.5 3.5 1.4 5L2 22l5.3-1.4c1.4.8 3.1 1.2 4.7 1.2 5.4 0 9.8-4.4 9.8-9.8S17.4 2 12.04 2zm5.7 13.9c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-2-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.5-4.7-5.6-4.9-.2-.2-1.3-1.8-1.3-3.4s.8-2.4 1.1-2.7c.3-.3.7-.4.9-.4h.7c.2 0 .5-.1.8.6.3.7 1 2.4 1.1 2.6.1.2.1.4 0 .6-.1.2-.2.4-.4.6-.1.1-.3.4-.4.5-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.3.7-.2.3.1 1.9.9 2.2 1.1.3.1.5.2.6.3.1.2.1.8-.1 1.5z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.94 8.5H4v11h2.94v-11zM5.47 4a1.72 1.72 0 1 0 0 3.44 1.72 1.72 0 0 0 0-3.44zM20 13.4c0-3-1.6-4.4-3.74-4.4-1.72 0-2.5.95-2.93 1.62V8.5h-2.94v11h2.94v-6.1c0-1.6.3-3.16 2.3-3.16 1.97 0 2 1.84 2 3.26v6h2.94v-6.1z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.4L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.5 4.4 2.9 11.6c-1 .4-1 1.9 0 2.3l4.5 1.4 1.7 5.3c.2.8 1.2 1 1.8.4l2.4-2.3 4.5 3.3c.7.5 1.6.1 1.8-.7l3-15c.2-1-.8-1.9-1.7-1.5zM7.9 14.4l9.3-6.1c.4-.3.9.1.6.5l-7.4 7.1-.3 3.1-1.2-3.9c-.1-.3 0-.7.4-.9z"/></svg>',
  pinterest: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.7 19.3c-.1-.8-.2-2.1 0-3l1.2-5.2s-.3-.6-.3-1.5c0-1.5.9-2.6 2-2.6.9 0 1.4.7 1.4 1.6 0 1-.6 2.4-.9 3.8-.3 1.1.4 2 1.7 2 2.1 0 3.6-2.2 3.6-5.3 0-2.2-1.6-3.8-4.4-3.8-3 0-4.9 2.2-4.9 4.7 0 .9.3 1.6.8 2.1.2.3.2.4.1.7l-.2.9c-.1.3-.3.4-.6.3-1.3-.6-2.1-2.4-2.1-3.9 0-3.2 2.3-6.2 6.9-6.2 3.6 0 6.4 2.6 6.4 5.9 0 3.6-2.3 6.5-5.4 6.5-1.1 0-2-.6-2.3-1.2l-.7 2.6c-.2.8-.8 1.9-1.2 2.6A10 10 0 0 0 12 2z"/></svg>',
  reddit: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.1 8.6a2.1 2.1 0 0 0-3.9-.7c-1.3-.1-2.7 0-3.9.4a2.1 2.1 0 0 0-3.8 1.2c0 .5.2 1 .5 1.4-.5.6-.8 1.3-.8 2 0 2.1 2.5 3.8 5.8 3.8s5.8-1.7 5.8-3.8c0-.6-.2-1.2-.6-1.7.4-.4.6-.9.6-1.5 0-.4-.1-.8-.3-1.1zM9.5 12.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm5 2.4c-.6.4-1.4.6-2.5.6s-1.9-.2-2.5-.6c-.2-.1-.4 0-.5.2-.1.2 0 .4.2.5.7.5 1.7.7 2.8.7s2.1-.2 2.8-.7c.2-.1.3-.3.2-.5s-.3-.3-.5-.2zm.5-2.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z"/></svg>',
  tumblr: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.6 21c-2.6 0-4.5-1.3-4.5-4.4v-5.2H7.7V8.7c2.2-.7 3.3-2.6 3.6-4.7h2.4v4.5h3.3v2.7h-3.3v4.6c0 1.3.6 1.9 1.5 1.9.5 0 1-.2 1.4-.5l.9 2.4c-.8.6-1.7 1.2-2.9 1.2z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1.1l2.1-2.1a5 5 0 0 0-7.1-7.1L11 5"/><path d="M14 11a5 5 0 0 0-7.1-.1L4.8 13a5 5 0 0 0 7.1 7.1L13 19"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

function icon(name) {
  return ICONS[name] || ICONS.check;
}

/* ---------- Navigation ---------- */
const NAV = [
  { key: 'home', label: 'Home', href: 'index.html' },
  { key: 'products', label: 'Products', href: 'products.html' },
  { key: 'quality', label: 'Quality', href: 'quality.html' },
  { key: 'about', label: 'About', href: 'about.html' },
  { key: 'blog', label: 'Blog', href: 'blog.html' },
  { key: 'contact', label: 'Contact', href: 'contact.html' }
];

function brandBlock(site, prefix, footer) {
  const logo = footer ? 'logo-white.png' : 'logo.png';
  return (
    '<a class="brand" href="' + prefix + 'index.html" aria-label="' + esc(site.brand_full) + ' — home">' +
    '<span class="brand__logo-wrap"><img class="brand__logo" src="' + prefix + 'assets/img/' + logo + '" alt="' + esc(site.brand) + '" width="320" height="86"' + (footer ? ' loading="lazy"' : '') + '><span class="brand__r" aria-hidden="true">®</span></span>' +
    '<span class="brand__divider" aria-hidden="true"></span>' +
    '<span class="brand__tag">' + esc(site.brand_tag) + '</span>' +
    '</a>'
  );
}

/** Cache-busting query for the stylesheet, derived from its mtime. */
let _cssVersion = null;
function cssVersion() {
  if (_cssVersion !== null) return _cssVersion;
  try {
    const fs = require('fs');
    const path = require('path');
    const p = path.resolve(__dirname, '..', '..', 'assets', 'css', 'style.css');
    _cssVersion = String(fs.statSync(p).mtimeMs).slice(0, 13);
  } catch (e) {
    _cssVersion = '';
  }
  return _cssVersion;
}

/** Inline above-the-fold CSS (assets/css/critical.css), minified, read once.
 *  Inlined in <head> so the first paint never waits on the stylesheet request;
 *  the full stylesheet then loads non-blocking and takes over. */
let _criticalCss = null;
function criticalCss() {
  if (_criticalCss !== null) return _criticalCss;
  try {
    const fs = require('fs');
    const path = require('path');
    const p = path.resolve(__dirname, '..', '..', 'assets', 'css', 'critical.css');
    _criticalCss = fs.readFileSync(p, 'utf8').trim();
  } catch (e) {
    _criticalCss = '';
  }
  return _criticalCss;
}

/** Turn a build path ("about.html", "products/dental-floss.html", "index.html")
 *  into the URL the site actually serves. Cloudflare drops the .html suffix
 *  and 307-redirects the old form, so every SEO URL must be the clean one. */
function cleanUrlPath(path) {
  let p = String(path || '');
  if (p === 'index.html') return '';
  p = p.replace(/\.html$/, '');
  return p;
}

/** Document head. `depth` = 0 for root pages, 1 for /blog/ and /products/ subfolders. */
function head(opts) {
  const site = opts.site;
  const depth = opts.depth || 0;
  const prefix = depth ? '../' : '';
  const canonical = site.url.replace(/\/$/, '') + '/' + cleanUrlPath(opts.path);
  const ogImage = site.url.replace(/\/$/, '') + '/' + (opts.image || 'assets/img/hero.jpg');
  const jsonLd = (opts.jsonLd || [])
    .map((block) => '<script type="application/ld+json">\n' + JSON.stringify(block, null, 2) + '\n</script>')
    .join('\n');

  return (
    '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(opts.title) + '</title>\n' +
    '<meta name="description" content="' + esc(opts.description) + '">\n' +
    '<meta name="robots" content="' + (opts.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large') + '">\n' +
    '<link rel="canonical" href="' + esc(canonical) + '">\n' +
    '<link rel="icon" href="' + prefix + 'assets/favicon-32.png" sizes="32x32">\n' +
    '<link rel="apple-touch-icon" href="' + prefix + 'assets/apple-touch-icon.png">\n' +
    '<link rel="manifest" href="' + prefix + 'site.webmanifest">\n' +
    '<meta name="theme-color" content="' + esc(site.theme_color) + '">\n' +
    // Yandex Webmaster ownership check (added 2026-12-14).
    '<meta name="yandex-verification" content="afcc5289268a57bd">\n' +
    // Tell search engines what this page is and where the English original lives.
    // hreflang is self-referential because the site is English-only for now; it
    // still helps Yandex/Google classify the page as English rather than guessing
    // from content, which matters for a .com with a Chinese-registered owner.
    '<meta http-equiv="content-language" content="en">\n' +
    '<link rel="alternate" hreflang="en" href="' + esc(canonical) + '">\n' +
    '<link rel="alternate" hreflang="x-default" href="' + esc(canonical) + '">\n\n' +
    '<meta property="og:type" content="' + (opts.ogType || 'website') + '">\n' +
    '<meta property="og:site_name" content="' + esc(site.brand_full) + '">\n' +
    '<meta property="og:title" content="' + esc(opts.ogTitle || opts.title) + '">\n' +
    '<meta property="og:description" content="' + esc(opts.description) + '">\n' +
    '<meta property="og:url" content="' + esc(canonical) + '">\n' +
    '<meta property="og:image" content="' + esc(ogImage) + '">\n' +
    '<meta property="og:locale" content="en_US">\n' +
    (opts.published ? '<meta property="article:published_time" content="' + esc(opts.published) + '">\n' : '') +
    (opts.ogType === 'article' ? '<meta property="article:author" content="' + esc(site.brand_full) + '">\n' : '') +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="twitter:title" content="' + esc(opts.ogTitle || opts.title) + '">\n' +
    '<meta name="twitter:description" content="' + esc(opts.description) + '">\n' +
    '<meta name="twitter:image" content="' + esc(ogImage) + '">\n\n' +
    // Above-the-fold CSS is inlined (no render-blocking request for first paint).
    // The full stylesheet then loads non-blocking via the media=print onload swap,
    // with a <noscript> fallback for clients without JavaScript.
    '<style>' + criticalCss() + '</style>\n' +
    '<link rel="preconnect" href="https://www.googletagmanager.com">\n' +
    '<link rel="preconnect" href="https://static.cloudflareinsights.com">\n' +
    '<link rel="stylesheet" href="' + prefix + 'assets/css/style.css?v=' + cssVersion() + '" media="print" onload="this.media=\'all\'">\n' +
    '<noscript><link rel="stylesheet" href="' + prefix + 'assets/css/style.css?v=' + cssVersion() + '"></noscript>\n\n' +
    // Google tag (gtag.js): GA4 measurement + Google Ads conversion tracking.
    // Skipped on noindex pages (404, admin) so they never pollute the data.
    (opts.noindex ? '' :
      '<!-- Google tag (gtag.js) -->\n' +
      '<script async src="https://www.googletagmanager.com/gtag/js?id=G-0CQRVPZ954"></script>\n' +
      '<script>\n' +
      '  window.dataLayer = window.dataLayer || [];\n' +
      '  function gtag(){dataLayer.push(arguments);}\n' +
      "  gtag('js', new Date());\n" +
      "  gtag('config', 'G-0CQRVPZ954');\n" +
      "  gtag('config', 'AW-7098486115');\n" +
      '</script>\n\n') +
    jsonLd + '\n' +
    '</head>\n'
  );
}

function header(site, activeKey, depth) {
  const prefix = depth ? '../' : '';
  const links = NAV.map((item) => {
    const current = item.key === activeKey ? ' aria-current="page"' : '';
    return '<a href="' + prefix + item.href + '"' + current + '>' + esc(item.label) + '</a>';
  }).join('\n      ');

  return (
    '<body>\n' +
    '<a class="skip-link" href="#main">Skip to main content</a>\n\n' +
    '<header class="site-header">\n' +
    '  <div class="container header-inner">\n' +
    '    ' + brandBlock(site, prefix, false) + '\n\n' +
    '    <nav class="nav" id="primary-nav" aria-label="Primary">\n' +
    '      ' + links + '\n' +
    '    </nav>\n\n' +
    '    <div class="header-cta">\n' +
    '      <a class="btn btn--primary btn--sm" href="' + prefix + 'contact.html#enquiry">Request a Quote</a>\n' +
    '      <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="primary-nav" aria-label="Toggle navigation menu">\n' +
    '        ' + ICONS.menu + '\n' +
    '      </button>\n' +
    '    </div>\n' +
    '  </div>\n' +
    '</header>\n\n' +
    '<main id="main">\n'
  );
}

function socialLinks(social, email) {
  const out = [];
  if (social.facebook) {
    out.push('<a href="' + esc(social.facebook) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc('YADA Oral Care on Facebook') + '">' + ICONS.facebook + '</a>');
  }
  if (social.linkedin) {
    out.push('<a href="' + esc(social.linkedin) + '" target="_blank" rel="noopener noreferrer" aria-label="YADA Oral Care on LinkedIn">' + ICONS.linkedin + '</a>');
  }
  if (social.whatsapp) {
    out.push('<a href="' + esc(social.whatsapp) + '" target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">' + ICONS.whatsapp + '</a>');
  }
  out.push('<a href="mailto:' + esc(email) + '" aria-label="Email ' + esc(email) + '">' + ICONS.mail + '</a>');
  return out.join('\n          ');
}

/* ---------- Floating share + back-to-top toolbar (all pages) ---------- */
// Rendered with data-share-* attributes so main.js can fill in the current
// page URL at click time (no per-page JS needed). Labels are plain English
// are set in main.js from the current language (html lang) or the
// window.yadaShareText object injected per language by the build.
function floatingBar(ctx, prefix) {
  const hrefFor = {
    whatsapp: 'https://wa.me/', facebook: 'https://www.facebook.com/', x: 'https://twitter.com/',
    linkedin: 'https://www.linkedin.com/', telegram: 'https://t.me/', pinterest: 'https://www.pinterest.com/',
    reddit: 'https://www.reddit.com/', vk: 'https://vk.com/', line: 'https://line.me/',
    email: 'mailto:'
  };
  const b = (key, attr, icon, label, extra) =>
    '      <a class="share-btn share-btn--' + attr + '" data-share="' + key + '" href="' + hrefFor[key] + '"' + (extra || '') + '>' + icon + '<span>' + label + '</span></a>\n';
  return (
    '<div class="floating-bar" data-floating-bar>\n' +
    '  <div class="floating-bar__share" id="share-menu" data-floating-share role="dialog" aria-modal="false" hidden>\n' +
    '    <p class="floating-bar__title" data-share-title></p>\n' +
    '    <div class="share-grid">\n' +
    b('whatsapp', 'wa', ICONS.whatsapp, 'WhatsApp', ' target="_blank" rel="noopener noreferrer"') +
    b('facebook', 'fb', ICONS.facebook, 'Facebook', ' target="_blank" rel="noopener noreferrer"') +
    '      <a class="share-btn share-btn--tw" data-share="x" href="https://twitter.com/" target="_blank" rel="noopener noreferrer">' + ICONS.x + '<span>X</span></a>\n' +
    b('linkedin', 'li', ICONS.linkedin, 'LinkedIn', ' target="_blank" rel="noopener noreferrer"') +
    b('telegram', 'tg', ICONS.telegram, 'Telegram', ' target="_blank" rel="noopener noreferrer"') +
    b('pinterest', 'pin', ICONS.pinterest, 'Pinterest', ' target="_blank" rel="noopener noreferrer"') +
    b('reddit', 'rd', ICONS.reddit, 'Reddit', ' target="_blank" rel="noopener noreferrer"') +
    '      <a class="share-btn share-btn--vk" data-share="vk" href="https://vk.com/" target="_blank" rel="noopener noreferrer"><span class="share-mark" aria-hidden="true">VK</span><span>VK</span></a>\n' +
    b('email', 'mail', ICONS.mail, 'Email') +
    '      <a class="share-btn share-btn--line" data-share="line" href="https://line.me/" target="_blank" rel="noopener noreferrer"><span class="share-mark" aria-hidden="true">LINE</span><span>LINE</span></a>\n' +
    '      <button class="share-btn share-btn--copy" type="button" data-share="copy">' + ICONS.copy + '<span>Copy link</span></button>\n' +
    '    </div>\n' +
    '    <p class="share-copied" data-share-copied role="status" aria-live="polite"></p>\n' +
    '  </div>\n' +
    '  <div class="floating-bar__btns">\n' +
    '    <button class="float-btn" type="button" data-share-toggle aria-expanded="false" aria-controls="share-menu" data-share-btn>' + ICONS.share + '</button>\n' +
    '    <button class="float-btn float-btn--top" type="button" data-back-to-top data-top-btn>' + ICONS.up + '</button>\n' +
    '  </div>\n' +
    '</div>\n\n'
  );
}

/** English share-toolbar strings for main.js (translated clones override this
 *  with their own dictionary values; the keys are the same). */
function shareTextJs() {
  return {
    copy: 'Copy link', copied: 'Link copied!',
    copyFail: 'Copy failed — long-press the link to copy it.',
    emailSubject: 'YADA Oral Care', title: 'Share this page', close: 'Close', top: 'Back to top'
  };
}

/** Bare company name -> sentence punctuation. Legal names such as
 *  "Shenzhen JiaYu Medical Devices Co., Ltd." already end with a dot, so the
 *  copyright line must not add a second one ("Ltd.."). */
function copyrightDot(name) {
  return /[.!?]$/.test(String(name || '').trim()) ? '' : '.';
}

function footer(ctx, depth) {
  const site = ctx.site;
  const contact = ctx.contact;
  const prefix = depth ? '../' : '';

  // Footer product list: grouped into columns of category families (the same
  // grouping as the products index) so 19+ SKUs never run as one long list.
  // Each category is a column with its items underneath; on narrow screens the
  // CSS collapses the columns into an accordion.
  const cats = [];
  ctx.products.forEach((p) => {
    const name = p.data.category || p.data.tag || 'Products';
    let c = cats.find((x) => x.name === name);
    if (!c) { c = { name, items: [] }; cats.push(c); }
    c.items.push(p);
  });
  const productLinks = cats
    .map((c) =>
      '<div class="footer-cat">\n' +
      '            <button class="footer-cat__toggle" type="button" aria-expanded="false">' + esc(c.name) + '</button>\n' +
      '            <ul class="footer-cat__list">\n' +
      c.items
        .map((p) => '              <li><a href="' + prefix + 'products/' + p.data.slug + '.html">' + esc(p.data.title) + '</a></li>')
        .join('\n') + '\n' +
      '            </ul>\n' +
      '          </div>'
    )
    .join('\n          ');

  return (
    '</main>\n\n' +
    floatingBar(ctx, prefix) +
    '<footer class="site-footer">\n' +
    '  <div class="container">\n' +
    '    <div class="footer-grid">\n' +
    '      <div class="footer-brand">\n' +
    '        ' + brandBlock(site, prefix, true) + '\n' +
    '        <p>' + esc(ctx.company.short_description) + '</p>\n' +
    '        <div class="socials">\n' +
    '          ' + socialLinks(ctx.social, contact.email) + '\n' +
    '        </div>\n' +
    '      </div>\n\n' +
    '      <div class="footer-products">\n' +
    '        <h3>Products</h3>\n' +
    '        <div class="footer-cats">\n' +
    '          ' + productLinks + '\n' +
    '        </div>\n' +
    '        <a class="footer-more" href="' + prefix + 'products.html">All products</a>\n' +
    '      </div>\n\n' +
    '      <div>\n' +
    '        <h3>Company</h3>\n' +
    '        <ul class="footer-links">\n' +
    '          <li><a href="' + prefix + 'about.html">About us</a></li>\n' +
    '          <li><a href="' + prefix + 'quality.html">Quality &amp; compliance</a></li>\n' +
    '          <li><a href="' + prefix + 'blog.html">Blog</a></li>\n' +
    '          <li><a href="' + prefix + 'blog/founder-story.html">Founder story</a></li>\n' +
    '          <li><a href="' + prefix + 'contact.html">Contact</a></li>\n' +
    '          <li><a href="' + prefix + 'privacy.html">Privacy Policy</a></li>\n' +
    '          <li><a href="' + prefix + 'terms.html">Terms of Use</a></li>\n' +
    '        </ul>\n' +
    '      </div>\n\n' +
    '      <div>\n' +
    '        <h3>Contact</h3>\n' +
    '        <ul class="footer-contact">\n' +
    '          <li>' + ICONS.pin + '<span>' + esc(contact.address_full) + '</span></li>\n' +
    '          <li>' + ICONS.phone + '<span><a href="' + esc(contact.phone_office_href) + '">' + esc(contact.phone_office) + '</a><br>' +
    '<a href="' + esc(contact.phone_mobile_href) + '">' + esc(contact.phone_mobile) + '</a></span></li>\n' +
    '          <li>' + ICONS.mail + '<a href="mailto:' + esc(contact.email) + '">' + esc(contact.email) + '</a></li>\n' +
    '          <li>' + ICONS.globe + '<a href="' + prefix + 'contact.html#map">View location on Google Maps</a></li>\n' +
    '        </ul>\n' +
    '      </div>\n' +
    '    </div>\n\n' +
    '    <div class="footer-bottom">\n' +
    '      <div>&copy; <span data-year>2026</span> ' + esc(ctx.company.legal_name) + copyrightDot(ctx.company.legal_name) + ' All rights reserved. ' +
    esc(site.brand) + ' is a brand of ' + esc(ctx.company.legal_name) + copyrightDot(ctx.company.legal_name) + '</div>\n' +
    '      <nav aria-label="Legal">\n' +
    '        <a href="' + prefix + 'privacy.html">Privacy Policy</a>\n' +
    '        <a href="' + prefix + 'terms.html">Terms of Use</a>\n' +
    '        <a href="' + prefix + 'contact.html">Contact</a>\n' +
    '      </nav>\n' +
    '    </div>\n' +
    '  </div>\n' +
    '</footer>\n\n' +
    '<div class="cookie" data-cookie role="region" aria-label="Cookie notice">\n' +
    '  <p>We use essential cookies to remember your preferences. Third-party services such as the embedded Google Map may set their own cookies when you interact with them. See our <a href="' + prefix + 'privacy.html">Privacy Policy</a>.</p>\n' +
    '  <div class="cookie__actions">\n' +
    '    <button class="btn btn--primary btn--sm" type="button" data-cookie-choice="accepted">Accept</button>\n' +
    '    <button class="btn btn--outline btn--sm" type="button" data-cookie-choice="essential">Essential only</button>\n' +
    '  </div>\n' +
    '</div>\n\n' +
    '<script>window.yadaShareText=' + JSON.stringify(shareTextJs()) + ';</script>\n' +
    '<script src="' + prefix + 'assets/js/main.js?v=' + cssVersion() + '" defer></script>\n' +
    '</body>\n</html>\n'
  );
}

/* ---------- Reusable blocks ---------- */

function breadcrumb(items) {
  const parts = items.map((it, i) => {
    if (it.href) {
      return '<a href="' + it.href + '">' + esc(it.label) + '</a><span>/</span>';
    }
    return esc(it.label);
  });
  return '<nav class="breadcrumb" aria-label="Breadcrumb">' + parts.join('') + '</nav>';
}

function pageHero(opts) {
  return (
    '<section class="page-hero">\n' +
    '  <div class="container">\n' +
    '    ' + breadcrumb(opts.crumbs) + '\n' +
    '    <h1>' + esc(opts.title) + '</h1>\n' +
    (opts.description ? '    <p>' + esc(opts.description) + '</p>\n' : '') +
    (opts.actions ? '    <div class="btn-row" style="margin-top:26px">\n      ' + opts.actions + '\n    </div>\n' : '') +
    '  </div>\n' +
    '</section>\n'
  );
}

function ctaBand(opts) {
  return (
    '<section class="section" style="padding-top:0">\n' +
    '  <div class="container">\n' +
    '    <div class="cta-band">\n' +
    '      <div>\n' +
    '        <h2>' + esc(opts.title) + '</h2>\n' +
    '        <p>' + esc(opts.description) + '</p>\n' +
    '      </div>\n' +
    '      <div class="btn-row">\n' +
    '        ' + opts.actions + '\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </div>\n' +
    '</section>\n'
  );
}

function productCard(product, prefix) {
  const d = product.data;
  return (
    '<article class="card">\n' +
    '  <div class="card__media">\n' +
    '    <img src="' + prefix + 'assets/img/' + esc(d.image) + '" alt="' + esc(d.image_alt) + '" width="900" height="813" loading="lazy">\n' +
    '  </div>\n' +
    '  <div class="card__body">\n' +
    '    <span class="card__tag">' + esc(d.tag) + '</span>\n' +
    '    <h3><a href="' + prefix + 'products/' + esc(d.slug) + '.html">' + esc(d.title) + '</a></h3>\n' +
    '    <p>' + esc(d.summary) + '</p>\n' +
    '    <a class="card__link" href="' + prefix + 'products/' + esc(d.slug) + '.html">View specifications' + ICONS.arrow + '</a>\n' +
    '  </div>\n' +
    '</article>'
  );
}

function postCard(post, prefix) {
  const d = post.data;
  return (
    '<article class="card">\n' +
    '  <div class="card__media">\n' +
    '    <img src="' + prefix + 'assets/img/' + esc(d.cover) + '" alt="' + esc(d.cover_alt) + '" width="' + (d.cover_w || 900) + '" height="' + (d.cover_h || 813) + '" loading="lazy">\n' +
    '  </div>\n' +
    '  <div class="card__body">\n' +
    '    <span class="card__tag">' + esc(d.category) + '</span>\n' +
    '    <h3><a href="' + prefix + 'blog/' + esc(d.slug) + '.html">' + esc(d.title) + '</a></h3>\n' +
    '    <p>' + esc(d.seo_description) + '</p>\n' +
    '    <div class="card__meta"><time datetime="' + esc(new Date(d.date).toISOString().slice(0,10)) + '">' + esc(require('./content').shortDate(d.date)) + '</time><span>·</span><span>' + esc(d.read_time) + '</span></div>\n' +
    '    <a class="card__link" href="' + prefix + 'blog/' + esc(d.slug) + '.html">Read article' + ICONS.arrow + '</a>\n' +
    '  </div>\n' +
    '</article>'
  );
}

/* ---------- JSON-LD builders ---------- */

function organizationLd(ctx) {
  const c = ctx.contact;
  const sameAs = [ctx.social.facebook, ctx.social.linkedin].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ctx.site.url.replace(/\/$/, '') + '/#organization',
    name: ctx.company.legal_name,
    alternateName: ctx.site.brand_full,
    url: ctx.site.url.replace(/\/$/, '') + '/',
    logo: ctx.site.url.replace(/\/$/, '') + '/assets/img/logo.png',
    image: ctx.site.url.replace(/\/$/, '') + '/assets/img/hero.jpg',
    description: ctx.company.schema_description,
    foundingDate: ctx.company.founded,
    email: c.email,
    telephone: c.phone_office_schema,
    address: {
      '@type': 'PostalAddress',
      streetAddress: c.street_address,
      addressLocality: ctx.company.city,
      postalCode: c.postal_code,
      addressCountry: 'CN'
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: c.phone_office_schema,
        contactType: 'customer service',
        areaServed: 'Worldwide',
        availableLanguage: ['English', 'Chinese']
      },
      {
        '@type': 'ContactPoint',
        telephone: c.phone_mobile_schema,
        contactType: 'sales',
        areaServed: 'Worldwide',
        availableLanguage: ['English', 'Chinese']
      }
    ],
    sameAs: sameAs
  };
}

function websiteLd(ctx) {
  const base = ctx.site.url.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': base + '/#website',
    url: base + '/',
    name: ctx.site.brand_full,
    publisher: {
      '@type': 'Organization',
      '@id': base + '/#organization',
      name: ctx.company.legal_name,
      url: base + '/'
    },
    inLanguage: 'en'
  };
}

function breadcrumbLd(ctx, crumbs, currentPath) {
  const base = ctx.site.url.replace(/\/$/, '');
  const list = [{ label: 'Home', href: 'index.html' }].concat(crumbs.filter((c) => c.href));
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: list.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      // Clean URL (Cloudflare serves /about, not /about.html); home is just '/'.
      item: base + '/' + c.href.replace(/^\.\.\//, '').replace(/\.html$/, '').replace(/^index$/, '')
    }))
  };
}

module.exports = {
  ICONS,
  icon,
  NAV,
  head,
  header,
  footer,
  floatingBar,
  brandBlock,
  socialLinks,
  breadcrumb,
  pageHero,
  ctaBand,
  productCard,
  postCard,
  organizationLd,
  websiteLd,
  breadcrumbLd
};
