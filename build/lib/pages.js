/* ==========================================================================
   YADA — page generators
   ========================================================================== */
const { esc, humanDate, shortDate, slugify } = require('./content');
const L = require('./layout');

/* ---------- Home ---------- */
function home(ctx) {
  const h = ctx.home;
  const site = ctx.site;

  const panelItems = h.hero.panel_items
    .map((t) => '<li>' + L.ICONS.check + '<span>' + esc(t) + '</span></li>')
    .join('\n          ');

  const stats = h.stats
    .map((s) => '<div>\n        <div class="stat__num">' + esc(s.num) + '</div>\n        <div class="stat__label">' + esc(s.label) + '</div>\n      </div>')
    .join('\n      ');

  const productCards = ctx.products.map((p) => L.productCard(p, '')).join('\n\n        ');

  const capabilities = h.capabilities.items
    .map(
      (it) =>
        '<div class="feature">\n' +
        '          <div class="feature__icon">' + L.icon(it.icon) + '</div>\n' +
        '          <h3>' + esc(it.title) + '</h3>\n' +
        '          <p>' + esc(it.text) + '</p>\n' +
        '        </div>'
    )
    .join('\n\n        ');

  const qualityPoints = h.quality.points
    .map((t) => '<li>' + L.ICONS.check + '<span>' + esc(t) + '</span></li>')
    .join('\n          ');

  const certs = h.certifications.items
    .map(
      (c) =>
        '<div class="cert">\n' +
        '          <div class="cert__badge">' + esc(c.badge) + '</div>\n' +
        '          <div>\n' +
        '            <h3>' + esc(c.title) + '</h3>\n' +
        '            <p>' + esc(c.text) + '</p>\n' +
        '          </div>\n' +
        '        </div>'
    )
    .join('\n\n        ');

  const steps = h.process.steps
    .map(
      (s) =>
        '<div class="feature">\n' +
        '          <div class="feature__icon"><strong>' + esc(s.num) + '</strong></div>\n' +
        '          <h3>' + esc(s.title) + '</h3>\n' +
        '          <p>' + esc(s.text) + '</p>\n' +
        '        </div>'
    )
    .join('\n\n        ');

  const postCards = ctx.posts.slice(0, 3).map((p) => L.postCard(p, '')).join('\n\n        ');

  // English landing guides, one card per product — keeps each guide within
  // three clicks of the home page.
  let guideCards = '';
  try {
    const landing = require('./landing');
    // All native landing pages, keyed by language. The home page of each
    // language shows the guides written for that language, so the cards are
    // in the visitor's language and point at the localized landing URLs.
    const allGuides = landing.readLanding();
    const guides = allGuides.filter((lp) => (lp.data.lang || 'en') === 'en');
    if (guides.length) {
      const guideCardList = (list, lang) =>
        list.map((lp) => {
          const url = landing.landingUrlPath ? landing.landingUrlPath(lp) : ('landing/' + lp.data.slug);
          const u = String(url).replace(/^\/+/, '').replace(/\.html$/, '');
          return '        <a class="card card--link" href="/' + esc(u) + '" style="display:block;padding:22px 24px;text-decoration:none">\n' +
            '          <span class="card__tag">' + esc((lp.data.product_slug || 'guide').replace(/-/g, ' ')) + '</span>\n' +
            '          <h3 style="margin:8px 0 6px;font-size:1.12rem">' + esc(lp.data.h1 || lp.data.title) + '</h3>\n' +
            '          <p style="margin:0;color:var(--ink-500);font-size:.95rem">' + esc(lp.data.description || '') + '</p>\n' +
            '        </a>';
        }).join('\n');
      guideCards = '  <!-- Buying guides -->\n' +
        '  <section class="section section--alt" id="buying-guides">\n' +
        '    <div class="container">\n' +
        '      <div class="section-head">\n' +
        '        <span class="eyebrow">Buying guides</span>\n' +
        '        <h2>Private label guides by market</h2>\n' +
        '        <p>Ten languages, one page per product: material, packaging and compliance notes for the market you are buying for.</p>\n' +
        '      </div>\n' +
        '      <div class="grid grid--3">\n' +
        guideCardList(guides, 'en') + '\n' +
        '      </div>\n' +
        '    </div>\n' +
        '  </section>\n\n';
    }
  } catch (e) { guideCards = ''; }

  const body =
    '  <!-- Hero -->\n' +
    '  <section class="hero">\n' +
    '    <div class="hero__bg">\n' +
    '      <picture>\n' +
    '        <source srcset="assets/img/hero.webp" type="image/webp" width="1506" height="907">\n' +
    '        <img src="assets/img/hero.jpg" alt="Dental floss spool, floss pick and toothbrush on a dark surface" width="1506" height="907" fetchpriority="high" decoding="async">\n' +
    '      </picture>\n' +
    '    </div>\n' +
    '    <div class="container hero__inner">\n' +
    '      <div>\n' +
    '        <span class="hero__badge">' + esc(h.hero.badge) + '</span>\n' +
    '        <h1>' + esc(h.hero.title) + '</h1>\n' +
    '        <p>' + esc(h.hero.description) + '</p>\n' +
    '        <div class="btn-row">\n' +
    '          <a class="btn btn--primary" href="contact.html#enquiry">' + esc(h.hero.primary_cta) + '</a>\n' +
    '          <a class="btn btn--ghost" href="products.html">' + esc(h.hero.secondary_cta) + '</a>\n' +
    '        </div>\n' +
    '      </div>\n\n' +
    '      <aside class="hero__panel" aria-label="What we offer">\n' +
    '        <h2>' + esc(h.hero.panel_title) + '</h2>\n' +
    '        <ul class="checklist">\n' +
    '          ' + panelItems + '\n' +
    '        </ul>\n' +
    '      </aside>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!-- Key facts -->\n' +
    '  <section class="stats" aria-label="Company facts">\n' +
    '    <div class="container stats__grid">\n' +
    '      ' + stats + '\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!-- Products -->\n' +
    '  <section class="section" id="products">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">' + esc(h.products_section.eyebrow) + '</span>\n' +
    '        <h2>' + esc(h.products_section.title) + '</h2>\n' +
    '        <p>' + esc(h.products_section.description) + '</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--3">\n' +
    '        ' + productCards + '\n' +
    '      </div>\n' +
    '      <div class="btn-row" style="margin-top:38px">\n' +
    '        <a class="btn btn--outline" href="products.html">See the full product range</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!-- Capabilities -->\n' +
    '  <section class="section section--alt" id="capabilities">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">' + esc(h.capabilities.eyebrow) + '</span>\n' +
    '        <h2>' + esc(h.capabilities.title) + '</h2>\n' +
    '        <p>' + esc(h.capabilities.description) + '</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--3">\n' +
    '        ' + capabilities + '\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!-- Quality -->\n' +
    '  <section class="section">\n' +
    '    <div class="container split">\n' +
    '      <div class="split__media">\n' +
    '        <img src="assets/img/quality-lab.jpg" alt="Technician inspecting oral care samples in a quality control laboratory" width="1506" height="907" loading="lazy">\n' +
    '      </div>\n' +
    '      <div>\n' +
    '        <span class="eyebrow">' + esc(h.quality.eyebrow) + '</span>\n' +
    '        <h2>' + esc(h.quality.title) + '</h2>\n' +
    '        <p class="lead">' + esc(h.quality.lead) + '</p>\n' +
    '        <ul class="icon-list" style="margin-top:22px">\n' +
    '          ' + qualityPoints + '\n' +
    '        </ul>\n' +
    '        <div class="btn-row" style="margin-top:30px">\n' +
    '          <a class="btn btn--outline" href="quality.html">How we manage quality</a>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!-- Certifications -->\n' +
    '  <section class="section section--warm" id="certifications">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">' + esc(h.certifications.eyebrow) + '</span>\n' +
    '        <h2>' + esc(h.certifications.title) + '</h2>\n' +
    '        <p>' + esc(h.certifications.description) + '</p>\n' +
    '      </div>\n' +
    '      <div class="cert-grid">\n' +
    '        ' + certs + '\n' +
    '      </div>\n' +
    '      <div class="btn-row" style="margin-top:34px">\n' +
    '        <a class="btn btn--outline" href="quality.html#what-we-can-document">What we can document</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!-- Process -->\n' +
    '  <section class="section section--alt" id="process">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head section-head--center">\n' +
    '        <span class="eyebrow">' + esc(h.process.eyebrow) + '</span>\n' +
    '        <h2>' + esc(h.process.title) + '</h2>\n' +
    '        <p>' + esc(h.process.description) + '</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--4">\n' +
    '        ' + steps + '\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    guideCards +
    '  <!-- Blog -->\n' +
    '  <section class="section" id="insights">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">' + esc(h.blog_section.eyebrow) + '</span>\n' +
    '        <h2>' + esc(h.blog_section.title) + '</h2>\n' +
    '        <p>' + esc(h.blog_section.description) + '</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--3">\n' +
    '        ' + postCards + '\n' +
    '      </div>\n' +
    '      <div class="btn-row" style="margin-top:38px">\n' +
    '        <a class="btn btn--outline" href="blog.html">Browse all articles</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  ' + L.ctaBand({
      title: h.cta.title,
      description: h.cta.description,
      actions:
        '<a class="btn btn--primary" href="contact.html#enquiry">' + esc(h.cta.primary) + '</a>\n' +
        '        <a class="btn btn--ghost" href="mailto:' + esc(ctx.contact.email) + '">' + esc(h.cta.secondary) + '</a>'
    });

  return (
    L.head({
      site: site,
      path: '',
      title: 'Private Label Dental Floss & Whitening Strips | YADA',
      description: 'YADA private label oral care manufacturer in Shenzhen: OEM dental floss, floss picks, whitening strips, toothbrushes and clinic consumables. Request a quote.',
      image: 'assets/img/hero.jpg',
      jsonLd: [L.organizationLd(ctx), L.websiteLd(ctx)]
    }) +
    L.header(site, 'home', 0) +
    body +
    L.footer(ctx, 0)
  );
}

/** Sentence punctuation for a company name that may already end in a dot
 *  ("Co., Ltd.") — avoids "Ltd.." in the about page intro and meta. */
function sentenceDot(name) {
  return /[.!?]$/.test(String(name || '').trim()) ? '' : '.';
}

/* ---------- Products index ---------- */
function productsIndex(ctx) {
  const site = ctx.site;

  // Group products into shopper-facing categories (all floss formats under
  // "Floss", standard + biodegradable picks under "Floss picks", ...). The
  // product-level `tag` distinguishes SKUs inside the category.
  // Category names are normalised (trim, single spaces, no trailing dots) so
  // the chip row, the category heading and the filter keys always agree.
  const cleanCat = (v) => String(v || '').replace(/\s+/g, ' ').trim().replace(/[.,;:]+$/, '');
  const categories = [];
  ctx.products.forEach((p) => {
    const name = cleanCat(p.data.category) || cleanCat(p.data.tag) || 'Products';
    let c = categories.find((x) => x.name === name);
    if (!c) { c = { name, id: 'cat-' + slugify(name), items: [] }; categories.push(c); }
    c.items.push(p);
  });

  // Filter keys are attribute values, never percent-encoded: the chip text and
  // the id="cat-..." anchor both come from the same slugified key.
  const chips = categories
    .map((c) => '<a class="chip" href="#' + esc(c.id) + '" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</a>')
    .join('\n        ');

  // Landing guide of the same product (English variant): products → guides,
  // putting the localized landing pages one hop closer to the home page.
  const guideByProduct = {};
  try {
    require('./landing').readLanding().forEach((lp) => {
      if ((lp.data.lang || 'en') !== 'en') return;
      const ps = lp.data.product_slug || 'dental-floss';
      if (!guideByProduct[ps]) guideByProduct[ps] = '/landing/' + lp.data.slug + '.html';
    });
  } catch (e) { /* landing module optional */ }

  let n = 0;
  const blocks = categories.map((c) => {
    const items = c.items
    .map((p) => {
      n += 1;
      const d = p.data;
      const num = String(n).padStart(2, '0');
      const guideHref = guideByProduct[d.slug] || '';
      const rows = (d.specs || [])
        .map((s) => '<tr><th>' + esc(s.label) + '</th><td>' + esc(s.value) + '</td></tr>')
        .join('\n            ');
      const highlights = (d.highlights || [])
        .map((t) => '<li>' + L.ICONS.check + '<span>' + esc(t) + '</span></li>')
        .join('\n            ');

      return (
        '  <section class="product-block" id="' + esc(d.slug) + '">\n' +
        '    <div class="container product-block__grid">\n' +
        '      <div class="product-block__media">\n' +
        '        <img src="assets/img/' + esc(d.image) + '" alt="' + esc(d.image_alt) + '" width="900" height="813" loading="lazy">\n' +
        '      </div>\n' +
        '      <div>\n' +
        '        <span class="eyebrow">' + num + ' · ' + esc(d.tag) + '</span>\n' +
        '        <h2>' + esc(d.title) + '</h2>\n' +
        '        <p>' + esc(d.intro) + '</p>\n' +
        (highlights
          ? '        <ul class="icon-list" style="margin-top:18px">\n            ' + highlights + '\n        </ul>\n'
          : '') +
        '        <table class="spec-table">\n          <tbody>\n            ' + rows + '\n          </tbody>\n        </table>\n' +
        '        <div class="btn-row" style="margin-top:26px">\n' +
        '          <a class="btn btn--primary btn--sm" href="contact.html#enquiry">Enquire about ' + esc(d.title.toLowerCase()) + '</a>\n' +
        '          <a class="btn btn--outline btn--sm" href="products/' + esc(d.slug) + '.html">Full details</a>\n' +
        (guideHref ? '          <a class="btn btn--ghost btn--sm" href="' + esc(guideHref) + '">Private label guide</a>\n' : '') +
        '        </div>\n' +
        '      </div>\n' +
        '    </div>\n' +
        '  </section>\n'
      );
    })
    .join('\n');

    const CATEGORY_INTRO = {
      Whitening: 'Teeth whitening under your brand: whitening strips, purple colour-correcting strips, whitening toothpaste, whitening mouthwash and whitening kits — peroxide or peroxide-free, private label and OEM/ODM.'
    };
    return (
      '  <div class="product-category" id="' + esc(c.id) + '" data-cat="' + esc(c.id) + '">\n' +
      '    <div class="container category-head">\n' +
      '      <span class="eyebrow">Category</span>\n' +
      '      <h2>' + esc(c.name) + '</h2>\n' +
      (CATEGORY_INTRO[c.name] ? '      <p class="category-intro">' + esc(CATEGORY_INTRO[c.name]) + '</p>\n' : '') +
      '    </div>\n' +
      items +
      '  </div>\n'
    );
  }).join('\n');

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'YADA oral care product range',
    itemListElement: ctx.products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'WebPage',
        name: p.data.title,
        url: ctx.site.url.replace(/\/$/, '') + '/products/' + p.data.slug
      }
    }))
  };

  const body =
    '  ' + L.pageHero({
      crumbs: [{ label: 'Home', href: 'index.html' }, { label: 'Products' }],
      title: 'Oral care product range',
      description: 'Every category below is available under your own brand (private label / OEM / ODM) or from our YADA range. Specifications are a starting point — we customise material, format, packaging and packing to fit your market and price point.',
      actions:
        '<a class="btn btn--primary" href="contact.html#enquiry">Request a quotation</a>\n' +
        '        <a class="btn btn--ghost" href="#products-list">Browse categories</a>'
    }) +
    '\n  <section class="section" style="padding:34px 0">\n' +
    '    <div class="container">\n' +
    '      <nav aria-label="Product categories" class="chip-row" data-product-cats>\n' +
    '        <a class="chip chip--all" href="#products-list" data-cat="all" aria-current="true">All products</a>\n' +
    '        ' + chips + '\n' +
    '      </nav>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <div class="product-list" id="products-list" data-product-list>\n' +
    blocks +
    '  </div>\n' +
    '\n  <section class="section section--alt">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head section-head--center">\n' +
    '        <span class="eyebrow">Customisation</span>\n' +
    '        <h2>What you can change</h2>\n' +
    '        <p>If it is not listed here, ask. Most of what we do is built to a buyer\'s specification rather than sold off a shelf.</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--4">\n' +
    '        <div class="feature"><h3>Product</h3><p>Material, thickness, flavour, wax, colour, bristle pattern, strip fit, kit contents.</p></div>\n' +
    '        <div class="feature"><h3>Packaging</h3><p>Format, size, structure, finish, window, insert, display and master carton.</p></div>\n' +
    '        <div class="feature"><h3>Branding</h3><p>Logo, typography, claims and multilingual copy for your target markets.</p></div>\n' +
    '        <div class="feature"><h3>Logistics</h3><p>Packing configuration, palletisation, labelling, incoterms and shipping route.</p></div>\n' +
    '      </div>\n' +
    '      <div class="btn-row" style="margin-top:36px;justify-content:center">\n' +
    '        <a class="btn btn--primary" href="contact.html#enquiry">Send us your specification</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!--IMPLANT-EN-ONLY-->' +
    '<section class="section">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Implant restorative consumables</span>\n' +
    '        <h2>Implant restorative consumables</h2>\n' +
    '        <p>Alongside our oral care range we supply implant restorative consumables for dental clinics and distributors: prosthetic accessories, restorative consumables, guided surgery supplies and digital workflow items — B2B only, under your specification.</p>\n' +
    '      </div>\n' +
    '      <div class="btn-row">\n' +
    '        <a class="btn btn--outline" href="/products/implant-restorative-consumables/">Implant restorative consumables</a>\n' +
    '        <a class="btn btn--ghost" href="/landing/implantology-consulting/">Implantology consumables — programme overview</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n' +
    '  <!--/IMPLANT-EN-ONLY-->\n\n' +
    '  ' + L.ctaBand({
      title: 'Need a sample before you commit?',
      description: 'Tell us which category and market you are targeting. We will confirm what we can sample and how quickly.',
      actions: '<a class="btn btn--primary" href="contact.html#enquiry">Request samples</a>'
    });

  return (
    L.head({
      site: site,
      path: 'products.html',
      title: 'Oral Care Products | Dental Floss, Picks & Whitening Strips',
      description: 'YADA oral care range: dental floss, floss picks, interdental brushes, whitening strips, toothbrushes, mouthwash and clinic consumables. Private label OEM/ODM.',
      image: 'assets/img/product-floss.jpg',
      jsonLd: [itemList, L.breadcrumbLd(ctx, [{ label: 'Products', href: 'products.html' }])]
    }) +
    L.header(site, 'products', 0) +
    body +
    L.footer(ctx, 0)
  );
}

/* ---------- Product detail ---------- */
function productDetail(ctx, product) {
  const d = product.data;
  const site = ctx.site;
  const base = site.url.replace(/\/$/, '');

  const rows = (d.specs || [])
    .map((s) => '<tr><th>' + esc(s.label) + '</th><td>' + esc(s.value) + '</td></tr>')
    .join('\n              ');
  const highlights = (d.highlights || [])
    .map((t) => '<li>' + L.ICONS.check + '<span>' + esc(t) + '</span></li>')
    .join('\n              ');
  const custom = (d.customisation || [])
    .map((t) => '<li>' + L.ICONS.check + '<span>' + esc(t) + '</span></li>')
    .join('\n              ');

  const related = d.related_post ? ctx.posts.find((p) => p.data.slug === d.related_post) : null;
  // Same-category siblings: shows the rest of this product's family so the
  // whitening range (strips, purple strips, mouthwash, toothpaste, kits, gel
  // kit) links to each other instead of only to the first products in the list.
  const sameCategory = ctx.products.filter((p) => p.data.slug !== d.slug && p.data.category === d.category).slice(0, 4);
  const siblings = ctx.products
    .filter((p) => p.data.slug !== d.slug && p.data.category !== d.category)
    .slice(0, 3);

  // Country/language landing pages for this product (content/landing/*.md).
  let landingLinks = '';
  try {
    const landing = require('./landing');
    const mine = landing.readLanding().filter((lp) => (lp.data.product_slug || 'dental-floss') === d.slug);
    if (mine.length) {
      landingLinks = mine
        .map((lp) => {
          const lang = lp.data.lang || 'en';
          const up = landing.landingUrlPath(lp);
          const href = '../' + up + '.html';
          return '<a class="card card--link" href="' + href + '" style="display:block;padding:22px 24px;text-decoration:none">' +
            '<span class="card__tag">' + esc(lang.toUpperCase()) + '</span>' +
            '<h3 style="margin:8px 0 6px;font-size:1.12rem">' + esc(lp.data.h1 || lp.data.title) + '</h3>' +
            '<p style="margin:0;color:var(--ink-500);font-size:.95rem">' + esc(lp.data.hero_description || lp.data.description || '') + '</p>' +
            '</a>';
        })
        .join('\n        ');
    }
  } catch (e) { /* landing module optional */ }

  // No Product / Offer structured data on product detail pages.
  // YADA is a B2B private-label / OEM manufacturer: every product is quote-only and the
  // catalogue is built per enquiry, so there is no public price. Google only accepts a
  // Product that carries offers / review / aggregateRating, and an Offer that carries a
  // real price (> 0). A price-less Offer fails with "price / priceSpecification.price
  // required in offers" (29 critical errors, 2026-12-25 Search Console), and dropping
  // only the Offer fails with "offers / review / aggregateRating required". Inventing a
  // price or a review is a structured-data policy violation, so we publish only what is
  // actually on the page: FAQPage + BreadcrumbList. No rich result is lost - a
  // quote-only page was never eligible for a price-based product snippet.

  const faqLd = (d.faqs && d.faqs.length)
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: d.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    : null;

  const body =
    '  ' + L.pageHero({
      crumbs: [
        { label: 'Home', href: '../index.html' },
        { label: 'Products', href: '../products.html' },
        { label: d.title }
      ],
      title: d.h1 || d.title,
      description: d.intro,
      actions:
        '<a class="btn btn--primary" href="../contact.html#enquiry">Request a quotation</a>\n' +
        '        <a class="btn btn--ghost" href="../contact.html#enquiry">Ask for samples</a>'
    }) +
    '\n  <section class="section">\n' +
    '    <div class="container detail-grid">\n' +
    '      <div class="detail-media">\n' +
    '        <img src="../assets/img/' + esc(d.image) + '" alt="' + esc(d.image_alt) + '" width="900" height="813" fetchpriority="high">\n' +
    '      </div>\n' +
    '      <div>\n' +
    '        <span class="eyebrow">At a glance</span>\n' +
    '        <h2>What makes this category work</h2>\n' +
    '        <ul class="icon-list">\n              ' + highlights + '\n        </ul>\n' +
    '        <div class="btn-row" style="margin-top:28px">\n' +
    '          <a class="btn btn--primary" href="../contact.html#enquiry">Enquire about ' + esc(d.title.toLowerCase()) + '</a>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section section--alt" id="specifications">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Specifications</span>\n' +
    '        <h2>Standard specification</h2>\n' +
    '        <p>This is the starting point, not a fixed product. Tell us your market and price point, and we will tell you what we would change.</p>\n' +
    '      </div>\n' +
    '      <div class="spec-panel">\n' +
    '        <table class="spec-table">\n          <tbody>\n              ' + rows + '\n          </tbody>\n        </table>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section" id="customisation">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Customisation</span>\n' +
    '        <h2>What you can change</h2>\n' +
    '        <p>If it is not listed here, ask. Most of what we produce is built to a buyer\'s specification rather than sold off a shelf.</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--2">\n' +
    '        <div class="feature">\n' +
    '          <h3>Available options</h3>\n' +
    '          <ul class="icon-list" style="margin-top:14px">\n              ' + custom + '\n          </ul>\n' +
    '        </div>\n' +
    '        <div class="feature">\n' +
    '          <h3>How to brief us</h3>\n' +
    '          <p>Tell us the product, your target market, the packaging format you have in mind and a rough quantity. A rough idea is enough to start — we will come back with a specification, MOQ, lead time and pricing.</p>\n' +
    '          <div class="btn-row" style="margin-top:22px">\n' +
    '            <a class="btn btn--outline btn--sm" href="../contact.html#enquiry">Send a brief</a>\n' +
    '          </div>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section section--alt">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Buyer notes</span>\n' +
    '        <h2>What buyers ask us first</h2>\n' +
    '      </div>\n' +
    '      <div class="prose">' + product.html + '</div>\n' +
    (related
      ? '      <div class="related-note">\n' +
        '        <span class="card__tag">Related reading</span>\n' +
        '        <h3><a href="../blog/' + esc(related.data.slug) + '.html">' + esc(related.data.title) + '</a></h3>\n' +
        '        <p>' + esc(related.data.seo_description) + '</p>\n' +
        '      </div>\n'
      : '') +
    '    </div>\n' +
    '  </section>\n\n' +
    (landingLinks
      ? '  <section class="section">\n' +
        '    <div class="container">\n' +
        '      <div class="section-head">\n' +
        '        <span class="eyebrow">Local buying guides</span>\n' +
        '        <h2>' + esc(d.title) + ' by market</h2>\n' +
        '      </div>\n' +
        '      <div class="grid grid--2">\n' +
        landingLinks +
        '\n      </div>\n' +
        '    </div>\n' +
        '  </section>\n\n'
      : '') +
    (sameCategory.length
      ? '  <section class="section section--alt">\n' +
        '    <div class="container">\n' +
        '      <div class="section-head">\n' +
        '        <span class="eyebrow">Same category</span>\n' +
        '        <h2>' + esc(d.category) + ' — more from this range</h2>\n' +
        '      </div>\n' +
        '      <div class="grid grid--3">\n' +
        '        ' + sameCategory.map((p) => L.productCard(p, '../')).join('\n\n        ') + '\n' +
        '      </div>\n' +
        '    </div>\n' +
        '  </section>\n\n'
      : '') +
    '  <section class="section">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">More products</span>\n' +
    '        <h2>Other categories</h2>\n' +
    '      </div>\n' +
    '      <div class="grid grid--3">\n' +
    '        ' + siblings.map((p) => L.productCard(p, '../')).join('\n\n        ') + '\n' +
    '      </div>\n' +
    '      <div class="btn-row" style="margin-top:38px">\n' +
    '        <a class="btn btn--outline" href="../products.html">See the full product range</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  ' + L.ctaBand({
      title: 'Planning a range in this category?',
      description: 'Send us your target market and quantity. You will get a straight answer on specification, MOQ and lead time.',
      actions: '<a class="btn btn--primary" href="../contact.html#enquiry">Start an enquiry</a>'
    });

  return (
    L.head({
      site: site,
      depth: 1,
      path: 'products/' + d.slug + '.html',
      title: d.seo_title || d.title + ' — YADA',
      description: d.seo_description || d.summary,
      image: 'assets/img/' + d.image,
      jsonLd: [
        faqLd,
        L.breadcrumbLd(ctx, [
          { label: 'Products', href: 'products.html' },
          { label: d.title, href: 'products/' + d.slug + '.html' }
        ])
      ].filter(Boolean)
    }) +
    L.header(site, 'products', 1) +
    body +
    L.footer(ctx, 1)
  );
}

/* ---------- Quality page ---------- */
function quality(ctx) {
  const site = ctx.site;
  const page = ctx.pages.quality;
  const d = page.data;

  const body =
    '  ' + L.pageHero({
      crumbs: [{ label: 'Home', href: 'index.html' }, { label: 'Quality & Compliance' }],
      title: d.hero_title || d.title,
      description: d.hero_description,
      actions:
        '<a class="btn btn--primary" href="contact.html#enquiry">Ask about documentation</a>\n' +
        '        <a class="btn btn--ghost" href="products.html">See the product range</a>'
    }) +
    '\n  <section class="section">\n' +
    '    <div class="container">\n' +
    '      <div class="prose prose--wide">' + page.html + '</div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <!--IMPLANT-EN-ONLY-->' +
    '<section class="section section--alt">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Also from YADA</span>\n' +
    '        <h2>Implant restorative consumables</h2>\n' +
    '        <p>The same specification-led process applies to our implant restorative consumables line: prosthetic accessories, restorative consumables, guided surgery supplies and digital workflow items for clinics and distributors. Scope and documentation are confirmed per market.</p>\n' +
    '      </div>\n' +
    '      <div class="btn-row">\n' +
    '        <a class="btn btn--outline" href="/products/implant-restorative-consumables/">Implant restorative consumables</a>\n' +
    '        <a class="btn btn--ghost" href="/landing/implantology-consulting/">Implantology consumables — programme overview</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n' +
    '  <!--/IMPLANT-EN-ONLY-->\n' +
    '  ' + L.ctaBand({
      title: 'Need something specific for your market?',
      description: 'Tell us which market you are selling into and what documentation you need. We will confirm clearly what we can support.',
      actions: '<a class="btn btn--primary" href="contact.html#enquiry">Talk to us</a>'
    });

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: d.title,
    url: site.url.replace(/\/$/, '') + '/quality.html',
    description: d.seo_description,
        about: {
      '@type': 'Organization',
      '@id': site.url.replace(/\/$/, '') + '/#organization',
      name: ctx.company.legal_name,
      url: site.url.replace(/\/$/, '') + '/'
        }
  };

  return (
    L.head({
      site: site,
      path: 'quality.html',
      title: d.seo_title || d.title,
      description: d.seo_description,
      image: 'assets/img/quality-lab.jpg',
      jsonLd: [faqLd, L.breadcrumbLd(ctx, [{ label: 'Quality & Compliance', href: 'quality.html' }])]
    }) +
    L.header(site, 'quality', 0) +
    body +
    L.footer(ctx, 0)
  );
}

/* ---------- About ---------- */
function about(ctx) {
  const site = ctx.site;
  const c = ctx.contact;

  const body =
    '  ' + L.pageHero({
      crumbs: [{ label: 'Home', href: 'index.html' }, { label: 'About' }],
      title: 'Built by someone who spent years looking at patients\' teeth',
      description: 'YADA is the oral care brand of ' + ctx.company.legal_name + sentenceDot(ctx.company.legal_name) + ' We were founded in ' + ctx.company.founded + ' in Shenzhen with a simple conviction: the products people use every day should be designed by people who understand the mouth.'
    }) +
    '\n  <section class="section">\n' +
    '    <div class="container split">\n' +
    '      <div>\n' +
    '        <span class="eyebrow">Who we are</span>\n' +
    '        <h2>A focused oral care supplier, not a catalogue</h2>\n' +
    '        <p class="lead">We work with brand owners, distributors, retail chains and dental clinics that need a reliable source of oral care products — with the flexibility to make the product fit their market rather than the other way round.</p>\n' +
    '        <p>Our range covers dental floss, floss picks, interdental brushes, teeth whitening strips, toothbrushes, mouthwash and clinic consumables. Within those categories we do both private label manufacturing for other brands and our own YADA range, and we treat the two with the same specification discipline.</p>\n' +
    '        <p>We are based in Fuyong, Shenzhen — one of the world\'s most connected manufacturing cities — which lets us move quickly on sampling, packaging and export logistics without the layers that slow larger organisations down.</p>\n' +
    '        <div class="btn-row" style="margin-top:26px">\n' +
    '          <a class="btn btn--outline" href="blog/founder-story.html">Read the founder story</a>\n' +
    '          <a class="btn btn--outline" href="products.html">See what we make</a>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '      <div class="split__media">\n' +
    '        <img src="assets/img/about-hero.jpg" alt="Bright modern oral care showroom and office interior in Shenzhen" width="1506" height="907" loading="lazy">\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section section--alt">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head section-head--center">\n' +
    '        <span class="eyebrow">What we stand for</span>\n' +
    '        <h2>Three commitments we do not trade away</h2>\n' +
    '      </div>\n' +
    '      <div class="grid grid--3">\n' +
    '        <div class="feature">\n' +
    '          <div class="feature__icon">' + L.ICONS.shield + '</div>\n' +
    '          <h3>Specification before price</h3>\n' +
    '          <p>We agree what the product is before we talk about what it costs. A cheaper product that does not match the brief is not a saving.</p>\n' +
    '        </div>\n' +
    '        <div class="feature">\n' +
    '          <div class="feature__icon">' + L.ICONS.eye + '</div>\n' +
    '          <h3>Transparency in the hard moments</h3>\n' +
    '          <p>If a lead time slips or a batch needs rework, you hear it from us first — with the reason and the recovery plan, not an excuse.</p>\n' +
    '        </div>\n' +
    '        <div class="feature">\n' +
    '          <div class="feature__icon">' + L.ICONS.people + '</div>\n' +
    '          <h3>Long relationships over one order</h3>\n' +
    '          <p>Most of our work is repeat business. That only happens if the second order is as good as the first, so we build for consistency.</p>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section" id="founder">\n' +
    '    <div class="container split">\n' +
    '      <div class="split__media">\n' +
    '        <img src="assets/img/quality-lab.jpg" alt="Quality control technician inspecting oral care samples" width="1506" height="907" loading="lazy">\n' +
    '      </div>\n' +
    '      <div>\n' +
    '        <span class="eyebrow">Founder</span>\n' +
    '        <h2>Wendy — from clinical practice to global supply</h2>\n' +
    '        <p>Before founding the company, Wendy worked in dental hygiene, where she saw the same gap again and again: patients were told to floss, but the products available to them were inconsistent, uncomfortable, or simply not designed for how people actually live.</p>\n' +
    '        <p>An encounter at a medical conference in Shenzhen — where international oral care innovation was on display — turned that frustration into a plan. She taught herself international trade, studied market requirements, and in ' + esc(ctx.company.founded) + ' founded JiaYu Medical in Shenzhen. The YADA brand followed, built around products she would be comfortable recommending to a patient herself.</p>\n' +
    '        <p>That clinical background still shapes how we work: we ask what the product does in the mouth, not just how it looks on the shelf.</p>\n' +
    '        <div class="btn-row" style="margin-top:26px">\n' +
    '          <a class="btn btn--primary" href="blog/founder-story.html">Read the full story</a>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section section--alt" id="quality">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Quality management</span>\n' +
    '        <h2>How a YADA order is controlled</h2>\n' +
    '        <p>Every order follows the same checkpoints, whether it is a sample run or a full container.</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--4">\n' +
    '        <div class="feature"><div class="feature__icon"><strong>01</strong></div><h3>Specification</h3><p>Material, dimensions, performance, packaging and labelling are documented and agreed before anything is produced.</p></div>\n' +
    '        <div class="feature"><div class="feature__icon"><strong>02</strong></div><h3>Material check</h3><p>Incoming floss, plastics, strips and packaging are checked against the approved specification before use.</p></div>\n' +
    '        <div class="feature"><div class="feature__icon"><strong>03</strong></div><h3>In-line inspection</h3><p>Production runs are monitored for consistency, with issues caught during the run rather than after it.</p></div>\n' +
    '        <div class="feature"><div class="feature__icon"><strong>04</strong></div><h3>Pre-shipment</h3><p>Finished goods are verified and photographed before shipment, and the report is shared with you.</p></div>\n' +
    '      </div>\n' +
    '      <div class="btn-row" style="margin-top:36px">\n' +
    '        <a class="btn btn--outline" href="quality.html">See the full quality process</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section section--warm" id="certifications">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Certifications &amp; compliance</span>\n' +
    '        <h2>What we can document</h2>\n' +
    '        <p>We publish only what we can actually provide. Certificates and test reports are supplied with your order or on request during onboarding.</p>\n' +
    '      </div>\n' +
    '      <div class="cert-grid">\n' +
    '        ' + ctx.home.certifications.items.map((c) =>
          '<div class="cert">\n' +
          '          <div class="cert__badge">' + esc(c.badge) + '</div>\n' +
          '          <div>\n' +
          '            <h3>' + esc(c.title) + '</h3>\n' +
          '            <p>' + esc(c.text) + '</p>\n' +
          '          </div>\n' +
          '        </div>'
        ).join('\n\n        ') + '\n' +
    '      </div>\n' +
    '      <div class="btn-row" style="margin-top:34px">\n' +
    '        <a class="btn btn--outline" href="quality.html#what-we-can-document">Read the full compliance notes</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section">\n' +
    '    <div class="container split">\n' +
    '      <div>\n' +
    '        <span class="eyebrow">Where we are</span>\n' +
    '        <h2>Shenzhen, China</h2>\n' +
    '        <p class="lead">Our office is in Fuhai Industrial Park, Fuyong, Shenzhen — close to the city\'s manufacturing base and its international logistics network.</p>\n' +
    '        <ul class="icon-list" style="margin-top:20px">\n' +
    '          <li>' + L.ICONS.check + '<span>Visitors are welcome by appointment — we are happy to walk you through samples and packaging options</span></li>\n' +
    '          <li>' + L.ICONS.check + '<span>Video calls available for buyers who cannot travel</span></li>\n' +
    '          <li>' + L.ICONS.check + '<span>Samples shipped worldwide by express courier</span></li>\n' +
    '        </ul>\n' +
    '        <div class="btn-row" style="margin-top:28px">\n' +
    '          <a class="btn btn--primary" href="contact.html">Contact us</a>\n' +
    '          <a class="btn btn--outline" href="contact.html#map">View on Google Maps</a>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '      <div class="split__media">\n' +
    '        <img src="assets/img/product-floss-picks.jpg" alt="Compact black dental floss pick with bamboo charcoal floss" width="900" height="813" loading="lazy">\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  ' + L.ctaBand({
      title: 'Let\'s talk about your range',
      description: 'Whether you are launching a first SKU or consolidating suppliers, we will give you a straight answer on what is feasible.',
      actions: '<a class="btn btn--primary" href="contact.html#enquiry">Start an enquiry</a>'
    });

  const aboutLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About ' + site.brand_full,
    url: site.url.replace(/\/$/, '') + '/about.html',
    mainEntity: {
      '@type': 'Organization',
      name: ctx.company.legal_name,
      alternateName: site.brand_full,
      foundingDate: ctx.company.founded,
      url: site.url.replace(/\/$/, '') + '/',
      email: c.email,
      telephone: c.phone_office_schema,
      address: {
        '@type': 'PostalAddress',
        streetAddress: c.street_address,
        addressLocality: ctx.company.city,
        postalCode: c.postal_code,
        addressCountry: 'CN'
      },
      sameAs: [ctx.social.facebook, ctx.social.linkedin].filter(Boolean)
    }
  };

  return (
    L.head({
      site: site,
      path: 'about.html',
      title: 'About ' + site.brand_full + ' | Oral Care Supplier',
      description: 'YADA is the oral care brand of ' + ctx.company.legal_name + sentenceDot(ctx.company.legal_name) + ' Founded in ' + ctx.company.founded + ', supplying floss, picks, whitening strips and clinic consumables.',
      image: 'assets/img/about-hero.jpg',
      jsonLd: [aboutLd, L.breadcrumbLd(ctx, [{ label: 'About', href: 'about.html' }])]
    }) +
    L.header(site, 'about', 0) +
    body +
    L.footer(ctx, 0)
  );
}

/* ---------- Blog index ---------- */

/** Landing guides ("by market") related to an article — connects the blog
 *  cluster with the localized landing pages in both directions. */
function relatedGuides(post) {
  try {
    const d = post.data;
    const hay = ((d.title || '') + ' ' + (d.seo_description || '') + ' ' + (d.category || '')).toLowerCase();
    const keywordMap = [
      ['dental-floss', /dental floss|floss material|pfas/],
      ['floss-picks', /floss pick|picks/],
      ['biodegradable-floss-picks', /biodegradable|eco|pla|bamboo/],
      ['interdental-brushes', /interdental/],
      ['whitening-strips', /whiten|bleach|pap|peroxide/],
      ['toothbrushes', /toothbrush/],
      ['mouthwash', /mouthwash|rinse/],
      ['clinic-consumables', /clinic|consumable/],
    ];
    const matched = keywordMap.filter(([, re]) => re.test(hay)).map(([slug]) => slug);
    if (!matched.length) return '';
    const guides = require('./landing').readLanding().filter(
      (lp) => (lp.data.lang || 'en') === 'en' && matched.includes(lp.data.product_slug)
    );
    if (!guides.length) return '';
    return (
      '\n  <section class="section section--alt">\n' +
      '    <div class="container">\n' +
      '      <div class="section-head">\n' +
      '        <span class="eyebrow">Buying guides</span>\n' +
      '        <h2>Private label guides by market</h2>\n' +
      '      </div>\n' +
      '      <div class="grid grid--3">\n' +
      guides.map((lp) => '        <a class="card card--link" href="/landing/' + esc(lp.data.slug) + '.html" style="display:block;padding:22px 24px;text-decoration:none">\n' +
        '          <span class="card__tag">' + esc((lp.data.product_slug || 'guide').replace(/-/g, ' ')) + '</span>\n' +
        '          <h3 style="margin:8px 0 6px;font-size:1.12rem">' + esc(lp.data.h1 || lp.data.title) + '</h3>\n' +
        '          <p style="margin:0;color:var(--ink-500);font-size:.95rem">' + esc(lp.data.description || '') + '</p>\n' +
        '        </a>').join('\n') + '\n' +
      '      </div>\n' +
      '    </div>\n' +
      '  </section>\n'
    );
  } catch (e) { return ''; }
}

/** Related products for an article — matches the article's topic to product
 *  categories so whitening/pick/floss articles link straight to the SKUs that
 *  answer the buyer's question (incl. the new whitening range). */
function relatedProducts(post, ctx) {
  try {
    const d = post.data;
    const hay = ((d.title || '') + ' ' + (d.seo_description || '') + ' ' + (d.category || '')).toLowerCase();
    const categoryMap = [
      [/whiten|bleach|pap|peroxide|strip\b/, 'Whitening'],
      [/floss pick|pick\b|picks\b/, 'Floss picks'],
      [/interdental/, 'Interdental care'],
      [/dental floss|floss material|pfas|string floss/, 'Floss'],
      [/toothbrush/, 'Brush & rinse'],
      [/mouthwash|rinse/, 'Whitening'],
      [/clinic|consumable/, 'Clinic supplies'],
      [/denture/, 'Denture care'],
    ];
    const cats = [];
    categoryMap.forEach(([re, cat]) => { if (re.test(hay) && cats.indexOf(cat) === -1) cats.push(cat); });
    if (!cats.length) return '';
    let prods = ctx.products.filter((p) => cats.indexOf(p.data.category) !== -1);
    if (!prods.length) return '';
    prods = prods.slice(0, 6);
    return (
      '\n  <section class="section">\n' +
      '    <div class="container">\n' +
      '      <div class="section-head">\n' +
      '        <span class="eyebrow">Related products</span>\n' +
      '        <h2>Products mentioned in this guide</h2>\n' +
      '      </div>\n' +
      '      <div class="grid grid--3">\n' +
      prods.map((p) => L.productCard(p, '../')).join('\n\n        ') + '\n' +
      '      </div>\n' +
      '    </div>\n' +
      '  </section>\n'
    );
  } catch (e) { return ''; }
}

function blogIndex(ctx) {
  const site = ctx.site;
  const cards = ctx.posts.map((p) => L.postCard(p, '')).join('\n\n        ');

  const categories = [];
  ctx.posts.forEach((p) => {
    if (categories.indexOf(p.data.category) === -1) categories.push(p.data.category);
  });

  const blogLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: site.brand_full + ' Blog',
    url: site.url.replace(/\/$/, '') + '/blog.html',
    description: 'Practical guides for oral care buyers: materials, compliance, private label sourcing and category planning.',
    publisher: { '@id': site.url.replace(/\/$/, '') + '/#organization' },
    blogPost: ctx.posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.data.title,
      url: site.url.replace(/\/$/, '') + '/blog/' + p.data.slug + '.html',
      datePublished: p.data.date,
      description: p.data.seo_description
    }))
  };

  const body =
    '  ' + L.pageHero({
      crumbs: [{ label: 'Home', href: 'index.html' }, { label: 'Blog' }],
      title: 'Practical reading for oral care buyers',
      description: 'Guides on materials, compliance, private label sourcing, category planning and the story behind YADA — written for people who buy, not for search engines.'
    }) +
    '\n  <section class="section">\n' +
    '    <div class="container">\n' +
    '      <div class="grid grid--3">\n' +
    '        ' + cards + '\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  ' + L.ctaBand({
      title: 'Have a question we have not covered?',
      description: 'Send it to us. If it is a question worth answering properly, it usually becomes an article.',
      actions: '<a class="btn btn--primary" href="contact.html#enquiry">Ask us</a>'
    });

  return (
    L.head({
      site: site,
      path: 'blog.html',
      title: 'Oral Care Sourcing Blog | Materials, Compliance & OEM',
      description: 'Buyer guides from YADA Oral Care: dental floss materials, whitening strip compliance, private label sourcing, category planning and the OEM process.',
      image: 'assets/img/product-floss.jpg',
      jsonLd: [blogLd, L.breadcrumbLd(ctx, [{ label: 'Blog', href: 'blog.html' }])]
    }) +
    L.header(site, 'blog', 0) +
    body +
    L.footer(ctx, 0)
  );
}

/* ---------- Blog post ---------- */
function blogPost(ctx, post, index) {
  const d = post.data;
  const site = ctx.site;
  const base = site.url.replace(/\/$/, '');
  const canonical = base + '/blog/' + d.slug + '.html';
  const ogImage = base + '/assets/img/' + d.cover;

  const next = ctx.posts[index + 1];
  const nextLink = next
    ? '<a href="' + esc(next.data.slug) + '.html">Next: ' + esc(next.data.title) + ' &rarr;</a>'
    : '';

  const postLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: d.title,
    description: d.seo_description,
    image: [ogImage],
    datePublished: d.date,
    dateModified: d.date,
    author: { '@type': 'Organization', name: ctx.company.legal_name, url: base + '/' },
    publisher: {
      '@type': 'Organization',
      name: ctx.company.legal_name,
      logo: { '@type': 'ImageObject', url: base + '/assets/img/logo.png' }
    },
    inLanguage: 'en'
  };

  const body =
    '  <section class="post-hero">\n' +
    '    <div class="container">\n' +
    '      ' + L.breadcrumb([
      { label: 'Home', href: '../index.html' },
      { label: 'Blog', href: '../blog.html' },
      { label: d.category }
    ]) + '\n' +
    '      <h1>' + esc(d.title) + '</h1>\n' +
    '      <div class="post-meta">\n' +
    '        <time datetime="' + esc(new Date(d.date).toISOString().slice(0,10)) + '">' + esc(humanDate(d.date)) + '</time>\n' +
    '        <span>·</span>\n' +
    '        <span>' + esc(d.read_time) + '</span>\n' +
    '        <span>·</span>\n' +
    '        <span>By ' + esc(site.brand_full) + '</span>\n' +
    '      </div>\n' +
    '      <div class="post-cover">\n' +
    '        <img src="../assets/img/' + esc(d.cover) + '" alt="' + esc(d.cover_alt) + '" width="' + (d.cover_w || 900) + '" height="' + (d.cover_h || 813) + '" fetchpriority="high">\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <article class="post-body">\n' +
    '    ' + post.html + '\n\n' +
    '    <div class="post-cta">\n' +
    '      <h3>Working on an oral care range?</h3>\n' +
    '      <p>Tell us the product, market and quantity you have in mind. We will come back with a realistic specification, MOQ and lead time — and tell you honestly if something is not feasible.</p>\n' +
    '      <div class="btn-row" style="margin-top:20px">\n' +
    '        <a class="btn btn--primary btn--sm" href="../contact.html#enquiry">Send an enquiry</a>\n' +
    '        <a class="btn btn--ghost btn--sm" href="../products.html">Browse the product range</a>\n' +
    '      </div>\n' +
    '      <p style="margin-top:14px;font-size:0.9rem">' +
    '        Follow new guides and factory updates on <a href="' + (ctx.social.facebook || 'https://www.facebook.com/JYYADA') + '" target="_blank" rel="noopener noreferrer">Facebook</a>' +
    '        or message us on <a href="' + (ctx.social.whatsapp || 'https://wa.me/8613421350239') + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>.' +
    '      </p>\n' +
    '    </div>\n\n' +
    '    <nav class="post-nav" aria-label="Article navigation">\n' +
    '      <a href="../blog.html">&larr; Back to all articles</a>\n' +
    '      ' + nextLink + '\n' +
    '    </nav>\n' +
    '  </article>\n' +
    relatedGuides(post) +
    relatedProducts(post, ctx);

  return (
    L.head({
      site: site,
      depth: 1,
      path: 'blog/' + d.slug + '.html',
      title: d.seo_title || d.title,
      description: d.seo_description,
      image: 'assets/img/' + d.cover,
      ogType: 'article',
      published: d.date,
      jsonLd: [
        postLd,
        L.breadcrumbLd(ctx, [
          { label: 'Blog', href: 'blog.html' },
          { label: d.title, href: 'blog/' + d.slug + '.html' }
        ])
      ]
    }) +
    L.header(site, 'blog', 1) +
    body +
    L.footer(ctx, 1)
  );
}

/* ---------- Contact ---------- */
function contact(ctx) {
  const site = ctx.site;
  const c = ctx.contact;

  const faqs = ctx.faqs;
  const faqHtml = faqs
    .map(
      (f, i) =>
        '<details' + (i === 0 ? ' open' : '') + '>\n' +
        '          <summary>' + esc(f.q) + '</summary>\n' +
        '          <div>' + esc(f.a) + '</div>\n' +
        '        </details>'
    )
    .join('\n        ');

  const addressLines = c.address_lines.map((l) => esc(l)).join('<br>');

  const body =
    '  ' + L.pageHero({
      crumbs: [{ label: 'Home', href: 'index.html' }, { label: 'Contact' }],
      title: 'Talk to us',
      description: 'Send us what you are looking for — product, market, quantity, packaging. You will get a direct answer from a person who can actually decide, not a ticket number.'
    }) +
    '\n  <section class="section" id="enquiry">\n' +
    '    <div class="container contact-grid">\n' +
    '      <div class="contact-card">\n' +
    '        <h2>Direct contact</h2>\n' +
    '        <p class="contact-card__lead">We reply to business enquiries in English or Chinese. WhatsApp and email are the fastest channels.</p>\n\n' +
    '        <ul class="contact-list">\n' +
    '          <li>' + L.ICONS.pin + '<div><strong>Address</strong>' + addressLines + '</div></li>\n' +
    '          <li>' + L.ICONS.phone + '<div><strong>Phone</strong><a href="' + esc(c.phone_office_href) + '">' + esc(c.phone_office) + '</a> (office)<br><a href="' + esc(c.phone_mobile_href) + '">' + esc(c.phone_mobile) + '</a> (mobile / WhatsApp)</div></li>\n' +
    '          <li>' + L.ICONS.mail + '<div><strong>Email</strong><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a></div></li>\n' +
    '          <li>' + L.ICONS.clock + '<div><strong>Working hours</strong>' + esc(c.hours) + '</div></li>\n' +
    '        </ul>\n\n' +
    '        <div class="socials" style="margin-top:30px">\n' +
    '          ' + L.socialLinks(ctx.social, c.email) + '\n' +
    '        </div>\n' +
    '      </div>\n\n' +
    '      <div class="form-card">\n' +
    '        <h2>Send an enquiry</h2>\n' +
    '        <p class="form-card__lead">The more you tell us, the more useful our first reply will be. Everything you share is treated as confidential.</p>\n\n' +
    '        <form data-enquiry-form novalidate>\n' +
    '          <div class="form-grid">\n' +
    '            <div class="field">\n' +
    '              <label for="f-name">Your name <span class="req">*</span></label>\n' +
    '              <input id="f-name" name="name" type="text" autocomplete="name" required>\n' +
    '              <span class="err" aria-live="polite"></span>\n' +
    '            </div>\n' +
    '            <div class="field">\n' +
    '              <label for="f-company">Company <span class="req">*</span></label>\n' +
    '              <input id="f-company" name="company" type="text" autocomplete="organization" required>\n' +
    '              <span class="err" aria-live="polite"></span>\n' +
    '            </div>\n' +
    '            <div class="field">\n' +
    '              <label for="f-email">Business email <span class="req">*</span></label>\n' +
    '              <input id="f-email" name="email" type="email" autocomplete="email" required>\n' +
    '              <span class="err" aria-live="polite"></span>\n' +
    '            </div>\n' +
    '            <div class="field">\n' +
    '              <label for="f-country">Country / market</label>\n' +
    '              <input id="f-country" name="country" type="text" autocomplete="country-name">\n' +
    '              <span class="err" aria-live="polite"></span>\n' +
    '            </div>\n' +
    '            <div class="field">\n' +
    '              <label for="f-product">Product interest</label>\n' +
    '              <select id="f-product" name="product">\n' +
    '                <option value="">Select a category</option>\n' +
    '                ' + ctx.products.map((p) => '<option value="' + esc(p.data.title) + '">' + esc(p.data.title) + '</option>').join('\n                ') + '\n' +
    '                <option value="Multiple / full range">Multiple categories / full range</option>\n' +
    '              </select>\n' +
    '              <span class="err" aria-live="polite"></span>\n' +
    '            </div>\n' +
    '            <div class="field">\n' +
    '              <label for="f-volume">Estimated order volume</label>\n' +
    '              <input id="f-volume" name="volume" type="text" placeholder="e.g. 20,000 pcs / 1x20ft">\n' +
    '              <span class="err" aria-live="polite"></span>\n' +
    '            </div>\n' +
    '            <div class="field field--full">\n' +
    '              <label for="f-message">What are you looking for? <span class="req">*</span></label>\n' +
    '              <textarea id="f-message" name="message" required placeholder="Product, packaging format, target market, certification needs, timeline…"></textarea>\n' +
    '              <span class="err" aria-live="polite"></span>\n' +
    '            </div>\n' +
    '          </div>\n\n' +
    '          <div class="btn-row" style="margin-top:8px">\n' +
    '            <button class="btn btn--primary" type="submit">Send enquiry</button>\n' +
    '            <a class="btn btn--outline" href="mailto:' + esc(c.email) + '">Email directly instead</a>\n' +
    '          </div>\n\n' +
    '          <div style="display:none" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>\n\n' +
    '          <p class="form-note">Your enquiry goes straight to <strong>' + esc(c.email) + '</strong> and we reply within one business day. We never share your details with third parties — see our <a href="privacy.html">Privacy Policy</a>.</p>\n' +
    '          <div class="form-status" data-form-status role="status" aria-live="polite"></div>\n' +
    '        </form>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section section--alt" id="map">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">Location</span>\n' +
    '        <h2>Find us in Shenzhen</h2>\n' +
    '        <p>Fuhai Industrial Park, Fuyong Street, Bao\'an District, Shenzhen. Visitors are welcome by appointment — let us know when you would like to come.</p>\n' +
    '      </div>\n\n' +
    '      <div class="map-wrap">\n' +
    '        <div class="map-box" data-map data-map-src="' + esc(ctx.map.embed_src) + '">\n' +
    '          <div class="map-placeholder">\n' +
    '            <div class="map-placeholder__pin" aria-hidden="true">' + L.ICONS.pin + '</div>\n' +
    '            <h3>' + esc(site.brand_full) + ' — Shenzhen</h3>\n' +
    '            <p>' + esc(c.address_full) + '</p>\n' +
    '            <button class="btn btn--primary btn--sm" type="button" data-map-load>Load Google Map</button>\n' +
    '            <p class="map-placeholder__note">The map is loaded from Google and may set Google\'s own cookies. It loads automatically once you accept cookies.</p>\n' +
    '          </div>\n' +
    '        </div>\n' +
    '        <div class="map-bar">\n' +
    '          <span>' + esc(c.address_full) + '</span>\n' +
    '          <a class="btn btn--outline btn--sm" href="' + esc(ctx.map.open_url) + '" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section" id="faq">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head section-head--center">\n' +
    '        <span class="eyebrow">FAQ</span>\n' +
    '        <h2>Questions buyers usually ask first</h2>\n' +
    '      </div>\n' +
    '      <div class="faq">\n' +
    '        ' + faqHtml + '\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n';

  const contactLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact ' + site.brand_full,
    url: site.url.replace(/\/$/, '') + '/contact.html',
    mainEntity: {
      '@type': 'Organization',
      name: ctx.company.legal_name,
      alternateName: site.brand_full,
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
        { '@type': 'ContactPoint', telephone: c.phone_office_schema, contactType: 'customer service', areaServed: 'Worldwide', availableLanguage: ['English', 'Chinese'] },
        { '@type': 'ContactPoint', telephone: c.phone_mobile_schema, contactType: 'sales', areaServed: 'Worldwide', availableLanguage: ['English', 'Chinese'] }
      ]
    }
  };

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  };

  return (
    L.head({
      site: site,
      path: 'contact.html',
      title: 'Contact ' + site.brand_full + ' | Enquiries & Samples',
      description: 'Contact ' + site.brand_full + ' in Shenzhen: phone ' + c.phone_office + ', mobile ' + c.phone_mobile + ', email ' + c.email + '. Fuhai Industrial Park, Fuyong, Shenzhen.',
      image: 'assets/img/about-hero.jpg',
      jsonLd: [contactLd, faqLd, L.breadcrumbLd(ctx, [{ label: 'Contact', href: 'contact.html' }])]
    }) +
    L.header(site, 'contact', 0) +
    body +
    L.footer(ctx, 0)
  );
}

/* ---------- Legal pages (privacy / terms) ---------- */
function legalPage(ctx, key, activeKey) {
  const page = ctx.pages[key];
  const d = page.data;

  const body =
    '  ' + L.pageHero({
      crumbs: [{ label: 'Home', href: 'index.html' }, { label: d.title }],
      title: d.title,
      description: d.hero_description || ''
    }) +
    '\n  <div class="legal">\n' +
    '    ' + page.html + '\n' +
    '  </div>\n';

  return (
    L.head({
      site: ctx.site,
      path: d.slug + '.html',
      title: d.seo_title || d.title + ' | ' + ctx.site.brand_full,
      description: d.seo_description
    }) +
    L.header(ctx.site, activeKey, 0) +
    body +
    L.footer(ctx, 0)
  );
}

/* ---------- 404 ---------- */
function notFound(ctx) {
  const body =
    '  <section class="notfound">\n' +
    '    <div class="container">\n' +
    '      <div class="code">404</div>\n' +
    '      <h1>We could not find that page</h1>\n' +
    '      <p>The page may have moved, or the link may be out of date. Here are the places most people are looking for.</p>\n' +
    '      <div class="btn-row" style="justify-content:center;margin-top:28px">\n' +
    '        <a class="btn btn--primary" href="index.html">Back to home</a>\n' +
    '        <a class="btn btn--outline" href="products.html">Browse products</a>\n' +
    '        <a class="btn btn--outline" href="contact.html">Contact us</a>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n';

  return (
    L.head({
      site: ctx.site,
      path: '404.html',
      title: 'Page not found | ' + ctx.site.brand_full,
      description: 'The page you were looking for could not be found.',
      noindex: true
    }) +
    L.header(ctx.site, '', 0) +
    body +
    L.footer(ctx, 0)
  );
}

module.exports = {
  home,
  productsIndex,
  productDetail,
  quality,
  about,
  blogIndex,
  blogPost,
  contact,
  legalPage,
  notFound
};
