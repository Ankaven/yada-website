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

const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(ROOT, 'assets');

/* ---------- helpers ---------- */

function rmrf(target) {
  if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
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

/* ---------- sitemap ---------- */

function buildSitemap(ctx, routes) {
  const base = ctx.site.url.replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const urls = routes
    .filter((r) => !r.noindex)
    .map((r) => {
      const loc = base + '/' + r.path;
      const lastmod = r.lastmod || today;
      const priority = r.priority || (r.path === '' ? '1.0' : '0.8');
      const changefreq = r.changefreq || 'monthly';
      return (
        '  <url>\n' +
        '    <loc>' + loc + '</loc>\n' +
        '    <lastmod>' + lastmod + '</lastmod>\n' +
        '    <changefreq>' + changefreq + '</changefreq>\n' +
        '    <priority>' + priority + '</priority>\n' +
        '  </url>'
      );
    })
    .join('\n');

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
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
    'Disallow: /assets/img/_originals/\n\n' +
    // Yandex-only directive, ignored by Google and Bing.
    // Clean-param stops Yandex from indexing tracking-param variants as
    // duplicates of the clean URL. (Host is deliberately omitted: Yandex
    // deprecated it for HTTPS sites, and www/non-www is already handled by
    // the 301 plus the canonical tag.)
    'Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid\n\n' +
    'Sitemap: ' + base + '/sitemap.xml\n'
  );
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
    routes.push({ path: 'products/' + product.data.slug + '.html', priority: '0.8', changefreq: 'monthly' });
  });

  // Blog posts
  ctx.posts.forEach((post, i) => {
    written.push(write('blog/' + post.data.slug + '.html', pages.blogPost(ctx, post, i)));
    routes.push({
      path: 'blog/' + post.data.slug + '.html',
      priority: '0.7',
      lastmod: post.data.date,
      changefreq: 'yearly'
    });
  });

  // Config files
  written.push(write('sitemap.xml', buildSitemap(ctx, routes)));
  written.push(write('robots.txt', robotsTxt(ctx)));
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

  const elapsed = Date.now() - started;
  console.log('Built ' + written.length + ' files + assets in ' + elapsed + ' ms');
  console.log('  products: ' + ctx.products.length);
  console.log('  posts:    ' + ctx.posts.length);
  console.log('  output:   ' + path.relative(ROOT, DIST) + '/');
}

build();
