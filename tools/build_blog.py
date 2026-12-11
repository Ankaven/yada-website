"""Builds the blog article pages from one shared template.

Run from the site root:  python tools/build_blog.py
Each post is defined in POSTS below; the template keeps header, footer,
structured data and navigation identical across all articles.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "blog")

SITE = "https://www.jyyada.com"

HEADER = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{canonical}">
<link rel="icon" href="../assets/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="../assets/apple-touch-icon.png">
<meta name="theme-color" content="#071624">

<meta property="og:type" content="article">
<meta property="og:site_name" content="YADA Oral Care">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{og_image}">
<meta property="og:locale" content="en_US">
<meta property="article:published_time" content="{date_iso}">
<meta property="article:author" content="YADA Oral Care">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{og_image}">

<link rel="stylesheet" href="../assets/css/style.css">

<script type="application/ld+json">
{json_ld}
</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>

<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="../index.html" aria-label="YADA Oral Care — home">
      <svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <rect width="40" height="40" rx="10" fill="#071624"/>
        <path d="M20 6.5c-6 0-11 3-11 8.6 0 4.8 1.9 7.8 3 12.6.9 3.8 1.7 6.8 3.6 6.8 1.7 0 2.2-4.4 3.6-4.4h1.6c1.4 0 1.9 4.4 3.6 4.4 1.9 0 2.7-3 3.6-6.8 1.1-4.8 3-7.8 3-12.6 0-5.6-5-8.6-11-8.6z" fill="#16b3a3"/>
      </svg>
      <span class="brand__text">
        <span class="brand__name">YADA</span>
        <span class="brand__tag">Oral Care</span>
      </span>
    </a>

    <nav class="nav" id="primary-nav" aria-label="Primary">
      <a href="../index.html">Home</a>
      <a href="../products.html">Products</a>
      <a href="../about.html">About</a>
      <a href="../blog.html" aria-current="page">Blog</a>
      <a href="../contact.html">Contact</a>
    </nav>

    <div class="header-cta">
      <a class="btn btn--primary btn--sm" href="../contact.html#enquiry">Request a Quote</a>
      <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="primary-nav" aria-label="Toggle navigation menu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
    </div>
  </div>
</header>

<main id="main">

  <section class="post-hero">
    <div class="container">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="../index.html">Home</a><span>/</span><a href="../blog.html">Blog</a><span>/</span>{category}</nav>
      <h1>{h1}</h1>
      <div class="post-meta">
        <time datetime="{date_iso}">{date_human}</time>
        <span>·</span>
        <span>{read_time}</span>
        <span>·</span>
        <span>By YADA Oral Care</span>
      </div>
      <div class="post-cover">
        <img src="../assets/img/{cover}" alt="{cover_alt}" width="{cover_w}" height="{cover_h}" fetchpriority="high">
      </div>
    </div>
  </section>

  <article class="post-body">
{body}

    <div class="post-cta">
      <h3>Working on an oral care range?</h3>
      <p>Tell us the product, market and quantity you have in mind. We will come back with a realistic specification, MOQ and lead time — and tell you honestly if something is not feasible.</p>
      <div class="btn-row" style="margin-top:20px">
        <a class="btn btn--primary btn--sm" href="../contact.html#enquiry">Send an enquiry</a>
        <a class="btn btn--ghost btn--sm" href="../products.html">Browse the product range</a>
      </div>
    </div>

    <nav class="post-nav" aria-label="Article navigation">
      <a href="../blog.html">&larr; Back to all articles</a>
      {next_link}
    </nav>
  </article>

</main>
"""

FOOTER = """<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="brand" href="../index.html" style="color:#fff">
          <svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
            <rect width="40" height="40" rx="10" fill="#12304a"/>
            <path d="M20 6.5c-6 0-11 3-11 8.6 0 4.8 1.9 7.8 3 12.6.9 3.8 1.7 6.8 3.6 6.8 1.7 0 2.2-4.4 3.6-4.4h1.6c1.4 0 1.9 4.4 3.6 4.4 1.9 0 2.7-3 3.6-6.8 1.1-4.8 3-7.8 3-12.6 0-5.6-5-8.6-11-8.6z" fill="#16b3a3"/>
          </svg>
          <span class="brand__text">
            <span class="brand__name" style="color:#fff">YADA</span>
            <span class="brand__tag" style="color:#8aa2b4">Oral Care</span>
          </span>
        </a>
        <p>Oral care products for brands, distributors and dental clinics worldwide. Private label, OEM/ODM and our own YADA range, shipped from Shenzhen, China.</p>
        <div class="socials">
          <a href="https://www.facebook.com/JYYADA?locale=zh_CN" target="_blank" rel="noopener noreferrer" aria-label="YADA Oral Care on Facebook">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.7h2.6l.4-3h-3V8.4c0-.9.3-1.5 1.5-1.5h1.6V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21h3z"/></svg>
          </a>
          <a href="https://wa.me/8613421350239" target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.8c0 1.8.5 3.5 1.4 5L2 22l5.3-1.4c1.4.8 3.1 1.2 4.7 1.2 5.4 0 9.8-4.4 9.8-9.8S17.4 2 12.04 2zm5.7 13.9c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-2-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.5-4.7-5.6-4.9-.2-.2-1.3-1.8-1.3-3.4s.8-2.4 1.1-2.7c.3-.3.7-.4.9-.4h.7c.2 0 .5-.1.8.6.3.7 1 2.4 1.1 2.6.1.2.1.4 0 .6-.1.2-.2.4-.4.6-.1.1-.3.4-.4.5-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.3.7-.2.3.1 1.9.9 2.2 1.1.3.1.5.2.6.3.1.2.1.8-.1 1.5z"/></svg>
          </a>
          <a href="mailto:wendy@jyyada.com" aria-label="Email wendy@jyyada.com">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
          </a>
        </div>
      </div>

      <div>
        <h3>Products</h3>
        <ul class="footer-links">
          <li><a href="../products.html#dental-floss">Dental Floss</a></li>
          <li><a href="../products.html#floss-picks">Floss Picks</a></li>
          <li><a href="../products.html#interdental-brushes">Interdental Brushes</a></li>
          <li><a href="../products.html#whitening-strips">Teeth Whitening Strips</a></li>
          <li><a href="../products.html#toothbrushes">Toothbrushes</a></li>
          <li><a href="../products.html#clinic-consumables">Clinic Consumables</a></li>
        </ul>
      </div>

      <div>
        <h3>Company</h3>
        <ul class="footer-links">
          <li><a href="../about.html">About us</a></li>
          <li><a href="../about.html#certifications">Certifications</a></li>
          <li><a href="../blog.html">Blog</a></li>
          <li><a href="founder-story.html">Founder story</a></li>
          <li><a href="../contact.html">Contact</a></li>
          <li><a href="../privacy.html">Privacy Policy</a></li>
          <li><a href="../terms.html">Terms of Use</a></li>
        </ul>
      </div>

      <div>
        <h3>Contact</h3>
        <ul class="footer-contact">
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
            <span>Building A2, 3A21, Fuhai Industrial Park, Fuyong Community, Fuyong Street, Shenzhen, 518100, China</span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v2.6a1.8 1.8 0 0 1-2 1.8 17.8 17.8 0 0 1-7.8-2.8 17.5 17.5 0 0 1-5.4-5.4A17.8 17.8 0 0 1 4 9.3a1.8 1.8 0 0 1 1.8-2h2.6a1.8 1.8 0 0 1 1.8 1.5c.1.9.4 1.7.7 2.5a1.8 1.8 0 0 1-.4 1.9l-1.1 1.1a14.4 14.4 0 0 0 5.4 5.4l1.1-1.1a1.8 1.8 0 0 1 1.9-.4c.8.3 1.6.6 2.5.7a1.8 1.8 0 0 1 1.7 1.9z"/></svg>
            <span><a href="tel:+8675527891050">+86 0755 2789 1050</a><br><a href="tel:+8613421350239">+86 134 2135 0239</a></span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
            <a href="mailto:wendy@jyyada.com">wendy@jyyada.com</a>
          </li>
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/></svg>
            <a href="../contact.html#map">View location on Google Maps</a>
          </li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <div>&copy; <span data-year>2026</span> Shenzhen JiaYu Medical Technology Co., Ltd. All rights reserved. YADA is a brand of Shenzhen JiaYu Medical Technology Co., Ltd.</div>
      <nav aria-label="Legal">
        <a href="../privacy.html">Privacy Policy</a>
        <a href="../terms.html">Terms of Use</a>
        <a href="../contact.html">Contact</a>
      </nav>
    </div>
  </div>
</footer>

<div class="cookie" data-cookie role="region" aria-label="Cookie notice">
  <p>We use essential cookies to remember your preferences. Third-party services such as the embedded Google Map may set their own cookies when you interact with them. See our <a href="../privacy.html">Privacy Policy</a>.</p>
  <div class="cookie__actions">
    <button class="btn btn--primary btn--sm" type="button" data-cookie-choice="accepted">Accept</button>
    <button class="btn btn--outline btn--sm" type="button" data-cookie-choice="essential">Essential only</button>
  </div>
</div>

<script src="../assets/js/main.js" defer></script>
</body>
</html>
"""

POSTS = [
    {
        "slug": "founder-story",
        "title": "From Dental Practice to Global Oral Care Supply: Wendy's Story | YADA",
        "description": "How a dental hygienist's frustration with what patients could actually buy became a Shenzhen oral care company serving B2B buyers worldwide.",
        "h1": "From dental practice to global oral care supply: Wendy's story",
        "category": "Founder story",
        "date_iso": "2026-11-18",
        "date_human": "18 November 2026",
        "read_time": "6 min read",
        "cover": "about-hero.jpg",
        "cover_alt": "Bright modern oral care showroom and office interior in Shenzhen",
        "cover_w": 1506,
        "cover_h": 907,
        "body": """
<p><strong>Wendy spent years looking at people's teeth.</strong> Before there was a company, there was a chair, a mirror and a conversation she had several times a day: <em>you need to clean between your teeth every day.</em></p>

<p>And then the patient would come back six months later, and the story was almost always the same. They had tried. The floss shredded, or it snapped, or it was so uncomfortable they gave up within a week. Or they had simply never been shown how to use it properly, and no product on the shelf made that easy.</p>

<h2>The gap between advice and product</h2>

<p>That gap is where the idea started. In clinical practice you see the consequences of product decisions made far away by people who never meet the patient. A floss that is technically fine but unpleasant to use is, in practice, a floss that does not get used. From the chair, that is not a small detail — it is the whole outcome.</p>

<blockquote>Most oral care products are designed for the shelf. Very few are designed for the mouth. That difference is the reason YADA exists.</blockquote>

<p>The turning point came at a medical conference in Shenzhen, where international oral care innovation was on display. Wendy saw what was possible when engineering and clinical thinking were treated as one discipline — and she saw how little of it was reaching the people who needed it most.</p>

<h2>Learning a second profession</h2>

<p>Deciding to do something about it meant starting again from zero. Wendy taught herself international trade: night classes, market research, regulatory requirements, the mechanics of shipping and payment. She studied what different markets actually require from an oral care product — not just the product itself, but the documentation, labelling and compliance around it.</p>

<p>In 2023 she founded JiaYu Medical in Shenzhen, in the middle of one of the world's most connected manufacturing cities. The mission was clear: bring better oral care products to market, and make them properly.</p>

<h2>Why there is a brand as well as a factory</h2>

<p>YADA came next — a brand built around products Wendy would be comfortable handing to a patient herself. The rule was simple: if it is not good enough to recommend in the clinic, it does not go into the box.</p>

<p>That same standard now applies to the private label work we do for other brands. When a client asks us to make their floss, we ask the same questions we would ask about our own: how does it feel, does it shred, does the packaging survive the journey, is the labelling right for the market it is going into?</p>

<h2>Smile for All</h2>

<p>One of the proudest moments came through the <em>Smile for All</em> initiative — YADA partnering with local schools and community centres to run free oral health check-ups and hand out educational material. In a remote village in Guangdong, the team fitted hundreds of children with their first set of toothbrushes. For many of them it was the first time anyone had explained why it mattered.</p>

<p>That is the part of the story that does not show up in a product catalogue, but it is the reason the company exists.</p>

<h2>What this means if you are buying from us</h2>

<p>If you are a brand owner, distributor or clinic buyer, here is what our background actually changes for you:</p>

<ul>
  <li><strong>Specification conversations are clinical, not cosmetic.</strong> We ask what the product needs to do in the mouth before we talk about the box.</li>
  <li><strong>We push back on bad briefs.</strong> If a material or format will not perform, we say so at the start rather than after the first production run.</li>
  <li><strong>We build for repeat orders.</strong> Consistency between the first and the fifth shipment is the whole point of a supply relationship.</li>
</ul>

<p>The company is young, and we would rather tell you that than pretend otherwise. What we do have is a founder who has seen what these products do — and a team that treats specification and quality control as the job, not the paperwork.</p>
""",
    },
    {
        "slug": "dental-floss-materials-guide",
        "title": "Dental Floss Materials Guide: Nylon, PTFE, UHMWPE, Expanding | YADA",
        "description": "A buyer's guide to dental floss materials: how nylon, PTFE, UHMWPE and expanding floss differ in feel, performance and cost, and how to choose for your market.",
        "h1": "Dental floss materials explained: nylon, PTFE, UHMWPE and expanding floss",
        "category": "Sourcing guide",
        "date_iso": "2026-11-04",
        "date_human": "4 November 2026",
        "read_time": "7 min read",
        "cover": "product-floss.jpg",
        "cover_alt": "White dental floss spool with a length of floss drawn out",
        "cover_w": 900,
        "cover_h": 813,
        "body": """
<p>When a buyer asks for "dental floss", they usually mean a product, not a material. But the material is what decides whether the floss glides, shreds, stretches or snaps — and it is the single biggest driver of both user experience and unit cost.</p>

<p>This guide covers the four materials you will meet when sourcing, and how to match them to a channel and price point.</p>

<h2>The four main floss materials</h2>

<table>
  <thead>
    <tr><th>Material</th><th>Structure</th><th>Feel and performance</th><th>Typical positioning</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Nylon (multifilament)</strong></td>
      <td>Many fine filaments twisted together</td>
      <td>Familiar, slightly textured, good friction for plaque removal. Can shred or fray in tight contacts if the quality is poor.</td>
      <td>Everyday and value retail</td>
    </tr>
    <tr>
      <td><strong>PTFE (monofilament)</strong></td>
      <td>Single smooth filament</td>
      <td>Slides easily through tight contacts, low friction, does not shred. Some users find it too slippery to grip.</td>
      <td>Premium and sensitive-positioned products</td>
    </tr>
    <tr>
      <td><strong>UHMWPE</strong></td>
      <td>Ultra-high-molecular-weight polyethylene, high strength</td>
      <td>Very strong, thin and smooth, resists snapping. Often used in picks and premium lines.</td>
      <td>Premium retail, floss picks</td>
    </tr>
    <tr>
      <td><strong>Expanding floss</strong></td>
      <td>Fibres that swell when wet</td>
      <td>Thin on the way in, then expands to clean a wider surface. Popular with people who have wider gaps or bridges.</td>
      <td>Specialist and dentist-recommended</td>
    </tr>
  </tbody>
</table>

<h2>Waxed or unwaxed?</h2>

<p>Wax changes the handling, not the cleaning. Waxed floss moves more easily through tight contacts and is generally more comfortable for new users. Unwaxed floss gives slightly more friction, which some users prefer, and is often chosen for a "natural" or minimalist positioning.</p>

<p>Lightly waxed sits between the two and is a common choice when a buyer wants comfort without the waxy feel. There are also coatings — whitening, fluoride, herbal — that add a claim and a cost, and should be chosen because the market actually asks for them, not because they sound good on a pack.</p>

<h2>Denier and thickness</h2>

<p>Denier describes the mass of the filament, and in practice it affects thickness, strength and mouthfeel. Thinner floss fits tight contacts but can feel sharp; thicker floss feels substantial but may not pass easily. Most retail products sit in a narrow band — the differences your customers notice are usually about the material and wax, not the exact denier.</p>

<h2>Flavour and colour</h2>

<p>Flavour is a marketing decision with a cost attached. Mint is the default in most markets; fruit flavours perform better with children and in some regions; unflavoured exists for a real segment of users who dislike the taste. Colour is mostly about shelf presence, though colour-changing floss has become a common novelty feature.</p>

<h2>How to choose</h2>

<ul>
  <li><strong>Value retail and supermarket own brand:</strong> nylon, waxed, mint. Proven, cost-efficient, easy to source consistently.</li>
  <li><strong>Premium retail and pharmacy:</strong> PTFE or UHMWPE, with a comfort or sensitivity story and packaging that supports the price.</li>
  <li><strong>Dentist-recommended or clinic channel:</strong> expanding floss or a thin, strong filament, with clear sizing and usage guidance.</li>
  <li><strong>Children's range:</strong> flavoured, softer handling, smaller pack sizes and packaging that makes the habit easy.</li>
  <li><strong>Floss picks:</strong> UHMWPE or nylon line on a moulded handle — the handle, not the filament, is where the quality is usually decided.</li>
</ul>

<h2>What to ask a supplier</h2>

<p>Before you commit, ask for the material and denier in writing, and ask for samples of two or three options side by side. Judge them the way a customer will: in the hand, in the mouth, and after a week of use. A spec sheet will not tell you whether the floss shreds at a tight contact — the sample will.</p>

<p>If you are planning a range, we are happy to put together a comparison set so you can make the decision on evidence rather than on a catalogue description.</p>
""",
    },
    {
        "slug": "teeth-whitening-strips-compliance",
        "title": "Teeth Whitening Strips: What Retail Buyers Should Check | YADA",
        "description": "A practical checklist for teeth whitening strips: active ingredients, concentration limits, labelling, documentation and the questions that prevent a costly relaunch.",
        "h1": "Teeth whitening strips: what retail buyers should check before listing",
        "category": "Compliance",
        "date_iso": "2026-10-21",
        "date_human": "21 October 2026",
        "read_time": "6 min read",
        "cover": "product-whitening.jpg",
        "cover_alt": "Unbranded box of teeth whitening strips with loose strips beside it",
        "cover_w": 900,
        "cover_h": 813,
        "body": """
<p>Teeth whitening strips are one of the highest-margin categories in oral care — and one of the easiest to get wrong. The product looks simple, but what you are allowed to sell, how you must label it and what you must be able to prove vary significantly between markets.</p>

<p>This is a buyer's checklist, not legal advice. Rules change, and the only authoritative answer comes from the regulator or a qualified adviser in your market. What we can do is tell you which questions to ask before you place an order.</p>

<h2>1. Which active ingredient, and at what concentration?</h2>

<p>Most whitening strips rely on a peroxide — hydrogen peroxide or carbamide peroxide, which breaks down into hydrogen peroxide. Peroxide-free formulations exist and are often chosen for markets with tighter restrictions or for consumers who want to avoid sensitivity.</p>

<p>Concentration limits are the critical variable. As an illustration of how differently markets treat the same product: in the EU, cosmetic oral products sold to consumers are limited to a very low hydrogen peroxide concentration, with higher concentrations restricted to products used under dental supervision. Other markets take different approaches, and some classify whitening products differently again.</p>

<p><strong>Ask your supplier for the exact active ingredient and concentration, in writing, per SKU.</strong> If they cannot state it precisely, that is the answer.</p>

<h2>2. How is the product classified in your market?</h2>

<p>The same strip can be a cosmetic, a medical device or an over-the-counter product depending on the jurisdiction and the claims made. Claims matter: "whitens teeth" and "treats discolouration" are not the same statement, and the second may move the product into a different regulatory category.</p>

<p>Decide your claims with your regulatory adviser before artwork is finalised — changing a claim after printing is expensive.</p>

<h2>3. What does the label have to say?</h2>

<p>Typically you will need to think about:</p>

<ul>
  <li>Full ingredient list in the required format and language</li>
  <li>Directions for use, including application time and course length</li>
  <li>Warnings and contraindications — sensitivity, gum contact, use with restorations</li>
  <li>Age restrictions where applicable</li>
  <li>Batch code, expiry date and responsible person / manufacturer details</li>
  <li>Net content and storage conditions</li>
</ul>

<p>Multi-market ranges are where problems appear: one pack, several languages, different warning requirements. Plan the artwork early.</p>

<h2>4. What documentation can the supplier provide?</h2>

<p>For a product you are putting your brand on, you should expect a file that supports what the label claims. Depending on the market and classification, that may include safety and stability data, ingredient documentation, test reports and conformity declarations.</p>

<p>Ask what exists <em>before</em> you order, and ask whether it covers the exact formulation you are buying — not a similar product from the same factory.</p>

<h2>5. Does the strip actually stay on the teeth?</h2>

<p>Compliance is necessary but not sufficient. The most common consumer complaint about whitening strips is that they slide off, which means the gel is not in contact with the tooth for the stated time — and the results disappoint.</p>

<p>Evaluate the strip geometry and adhesion in the sample stage, not on the shelf. A strip that fits the arch well and stays put will outsell a technically compliant strip that customers cannot keep in place.</p>

<h2>6. Sensitivity</h2>

<p>Temporary sensitivity is the most common side effect of peroxide-based whitening. It is worth deciding in advance how your product addresses it — lower concentration, shorter application time, a desensitising ingredient, or clear guidance to pause use. Being upfront on the pack builds trust and reduces returns.</p>

<h2>The short version</h2>

<p>Before listing a whitening strip: know the active and its concentration, confirm the classification and claims for each market, plan the label with the regulations in front of you, get the supporting file from the supplier, and test the strip on real teeth. If any of those are unclear, pause — a relaunch costs far more than a delay.</p>

<p>We supply peroxide and peroxide-free formulations and can tell you clearly what documentation we can provide for each. If your market needs something we cannot support, we will say so at the start.</p>
""",
    },
    {
        "slug": "private-label-dental-floss-partner",
        "title": "Choosing a Private Label Dental Floss Partner: 7 Questions | YADA",
        "description": "Seven questions that reveal whether a private label oral care supplier can actually deliver — before you commit to artwork, tooling and a first production run.",
        "h1": "How to choose a private label dental floss partner: 7 questions to ask",
        "category": "Sourcing guide",
        "date_iso": "2026-10-07",
        "date_human": "7 October 2026",
        "read_time": "8 min read",
        "cover": "quality-lab.jpg",
        "cover_alt": "Technician inspecting oral care samples in a quality control laboratory",
        "cover_w": 1506,
        "cover_h": 907,
        "body": """
<p>Every supplier says the same three things: good quality, competitive price, on-time delivery. The differences only show up later — usually when the second order does not match the first, or when a compliance file cannot be produced for a retail buyer.</p>

<p>These are the questions that separate suppliers who can deliver from suppliers who can sell.</p>

<h2>1. Who actually makes the product?</h2>

<p>Ask directly whether you are talking to a manufacturer, a trading company, or a manufacturer with a trading arm. There is nothing wrong with any of these, but you should know which one you have, because it determines who controls quality and who is accountable when something goes wrong.</p>

<p>A good follow-up: <em>who inspects the goods before shipment, and can I see the report?</em></p>

<h2>2. Can you put the specification in writing?</h2>

<p>Material, denier, wax, flavour, dimensions, pack counts, packaging materials, labelling, tolerances. If a supplier will not document the specification, you have no basis for rejecting a batch that does not match — and no protection if a dispute arises.</p>

<h2>3. What is the real MOQ, and why?</h2>

<p>MOQ is usually driven by material and packaging minimums, not by the supplier's preference. A supplier who explains <em>why</em> the minimum exists is telling you something useful about their production. A supplier who quotes an unrealistically low MOQ is often telling you the first order will not be a priority.</p>

<h2>4. What happens between approval and shipment?</h2>

<p>Ask for the actual sequence: artwork proof, approval, production, inspection, documentation, loading. Where can you intervene, and where can you not? Buyers who understand the checkpoints get fewer surprises.</p>

<h2>5. What documentation can you provide, for this exact product?</h2>

<p>Certificates and test reports are easy to promise in a sales email and hard to produce for a specific formulation. Ask what exists for the product you are buying, not for "our range". If your market requires registrations you must arrange yourself, a good supplier will tell you that early rather than after the deposit.</p>

<h2>6. How do you handle a problem?</h2>

<p>Something will go wrong eventually — that is true of every supply relationship. What matters is the response. Ask about a past issue and how it was resolved. A supplier who answers candidly is more trustworthy than one who claims nothing has ever gone wrong.</p>

<h2>7. Who will I be talking to in six months?</h2>

<p>Account churn is one of the most common frustrations in sourcing. Ask whether you will have a named contact, and whether that person can actually make decisions. A supplier who gives you a single accountable contact is signalling how they intend to treat the relationship.</p>

<h2>What good answers look like</h2>

<ul>
  <li>Specific numbers with the reasoning behind them</li>
  <li>Willingness to say "that is not feasible" or "I don't know, let me check"</li>
  <li>Samples that match what was described</li>
  <li>Documentation offered before you ask for it</li>
  <li>Clear answers about who does what, and when</li>
</ul>

<h2>And what to watch for</h2>

<ul>
  <li>Prices that are dramatically below everyone else, with no explanation</li>
  <li>Vague answers on material, concentration or certification</li>
  <li>Pressure to skip samples or to approve artwork quickly</li>
  <li>No written specification, no inspection report, no documentation</li>
</ul>

<p>Choosing a partner is not about finding the cheapest quote. It is about finding the supplier who will still be delivering what you approved, on the fifth order, when nobody is watching.</p>
""",
    },
    {
        "slug": "floss-picks-vs-string-floss",
        "title": "Floss Picks vs String Floss: How to Plan Your SKU Range | YADA",
        "description": "Floss picks and string floss serve different buyers. How to decide what to list, where to place it and what to bundle when planning an oral care range.",
        "h1": "Floss picks vs string floss: how to plan your SKU range",
        "category": "Category planning",
        "date_iso": "2026-09-16",
        "date_human": "16 September 2026",
        "read_time": "5 min read",
        "cover": "product-floss-picks.jpg",
        "cover_alt": "Dental floss picks in white and mint green",
        "cover_w": 900,
        "cover_h": 813,
        "body": """
<p>String floss and floss picks are often treated as substitutes. They are not — they are two different products for two different moments, and a range that carries both usually outperforms a range that picks one.</p>

<h2>Who buys what</h2>

<p><strong>String floss buyers</strong> tend to be habitual users. They already know how to floss, they care about the feel of the material, and they are often willing to pay more for a premium filament. They are also the segment most likely to respond to a clinical or dentist-recommended positioning.</p>

<p><strong>Floss pick buyers</strong> are often people who never quite got the hang of string floss, or who want something they can keep in a bag, a car or a desk drawer. The purchase is about convenience and removing friction, not about technique.</p>

<h2>Where each format belongs</h2>

<ul>
  <li><strong>Pharmacy and dental channels:</strong> string floss leads, with picks as an add-on. Advice-led environments favour the format professionals recommend.</li>
  <li><strong>Supermarket and mass retail:</strong> both work, but picks often win on shelf presence and impulse purchase, especially in multipacks near the checkout.</li>
  <li><strong>Convenience, travel and hotel:</strong> picks dominate. Individual or small-pack formats are the natural fit.</li>
  <li><strong>E-commerce:</strong> multipacks and bundles perform well, and the listing can do the educational work that a shelf cannot.</li>
</ul>

<h2>What to put in the range</h2>

<p>A sensible starter range for most brands:</p>

<ol>
  <li>One everyday string floss — waxed, mint, standard retail length. This is the volume SKU.</li>
  <li>One premium string floss — PTFE, UHMWPE or expanding — to carry the margin and the brand story.</li>
  <li>One floss pick SKU in a mid-size pack, positioned on convenience.</li>
  <li>Optionally, a travel or multipack format to lift basket value.</li>
</ol>

<p>Resist the urge to launch six floss variants at once. Depth in two or three SKUs beats a shallow range that is hard to keep in stock and hard to explain.</p>

<h2>Bundling</h2>

<p>Floss pairs naturally with toothbrushes and mouthwash. A bundle that includes a pick format alongside a brush is a low-cost way to introduce customers to a category they may not otherwise try — and it is a good way to move slower-moving inventory without discounting.</p>

<h2>The one thing to get right</h2>

<p>For picks, the handle matters more than most buyers expect. It is what the customer holds, and a flimsy or awkward handle undermines the whole proposition. For string floss, the material and wax matter most. Spend your quality attention accordingly.</p>

<p>If you are planning a range and want to compare formats side by side, we can put together a sample set covering both.</p>
""",
    },
    {
        "slug": "oem-process-moq-lead-time",
        "title": "From Brief to Shipment: How an OEM Oral Care Order Runs | YADA",
        "description": "What happens at each stage of an OEM oral care order — specification, sampling, artwork, production, inspection and delivery — and what buyers should be asked for.",
        "h1": "From brief to shipment: how an OEM oral care order actually runs",
        "category": "Process",
        "date_iso": "2026-09-02",
        "date_human": "2 September 2026",
        "read_time": "7 min read",
        "cover": "product-toothbrush.jpg",
        "cover_alt": "Four manual toothbrushes standing upright",
        "cover_w": 900,
        "cover_h": 813,
        "body": """
<p>Most sourcing problems are not caused by bad factories. They are caused by unclear handovers — a buyer assumes something was agreed, a supplier assumes something was understood, and nobody checks until the goods arrive.</p>

<p>Here is how an oral care OEM order should run, stage by stage, and what you should be asked for at each point.</p>

<h2>Stage 1 — Brief</h2>

<p>You provide: product category, target market, packaging format, approximate quantity, any compliance or labelling requirements, and your target price if you have one.</p>

<p>A brief does not need to be technical. "Mint waxed nylon floss, 50 m, in a folding carton with our logo, for the UK market, around 20,000 units" is enough to start a useful conversation.</p>

<h2>Stage 2 — Specification and quotation</h2>

<p>The supplier comes back with a specification, MOQ, lead time and pricing. This is the moment to be precise, because everything downstream is measured against it.</p>

<p>You should receive: material and construction, dimensions and tolerances, pack configuration, packaging materials, labelling scope, and the documentation that can be provided.</p>

<p><strong>Do not skip the written specification.</strong> It is the reference point for inspection, for any claim, and for resolving disagreements.</p>

<h2>Stage 3 — Sampling</h2>

<p>Samples let you judge what a specification cannot describe: feel, strength, comfort, packaging quality, print fidelity.</p>

<p>Judge them in the way a customer will. Use the product, not just the spec sheet. Check the pack survives a courier journey. Check the print is sharp and the colours are right. If something is wrong, say so now — this is the cheapest moment to change it.</p>

<h2>Stage 4 — Artwork and approval</h2>

<p>Packaging artwork is proofed and signed off before printing. This stage is where most delays come from, and almost always because of content rather than design: ingredient lists, warnings, translations, responsible-person details.</p>

<p>Have the regulatory requirements for your market confirmed before artwork starts, and allow time for a proper proof review. Approving artwork is the point at which the production clock normally starts.</p>

<h2>Stage 5 — Production</h2>

<p>Production runs against the approved specification and artwork. You should be told the realistic schedule and updated if it moves — early, not late.</p>

<h2>Stage 6 — Inspection</h2>

<p>Before shipment, finished goods are checked against the specification and a report is issued, usually with photographs. This is your opportunity to catch problems while the goods are still at the factory rather than at your warehouse.</p>

<p>Ask what the inspection covers: quantity, appearance, packaging, labelling, batch codes, carton marking, and any product-specific checks.</p>

<h2>Stage 7 — Documentation and shipment</h2>

<p>Export paperwork — commercial invoice, packing list, certificate of origin and any product documentation — is prepared and the goods are shipped on the agreed terms. You should know the incoterm, the route and the expected arrival before the goods leave.</p>

<h2>What determines lead time</h2>

<p>Lead time is not a fixed number; it is a function of:</p>

<ul>
  <li>Product complexity and material availability</li>
  <li>Order quantity and production scheduling</li>
  <li>Packaging complexity — printed cartons, special finishes and inserts all add time</li>
  <li>Artwork approval — the single most common cause of delay</li>
  <li>Shipping route and destination</li>
</ul>

<p>Anyone who quotes a lead time without asking these questions is guessing. A realistic supplier will give you a range and tell you what would shorten or lengthen it.</p>

<h2>The buyer's checklist</h2>

<ol>
  <li>Specification in writing before production</li>
  <li>Samples approved before artwork</li>
  <li>Artwork proofed and signed off in writing</li>
  <li>Inspection report before shipment</li>
  <li>Documentation confirmed before the goods leave</li>
</ol>

<p>If a supplier resists any of these, that is information too.</p>
""",
    },
]


def build():
    os.makedirs(OUT_DIR, exist_ok=True)
    for index, post in enumerate(POSTS):
        nxt = POSTS[index + 1] if index + 1 < len(POSTS) else None
        next_link = ""
        if nxt:
            next_link = '<a href="{slug}.html">Next: {h1} &rarr;</a>'.format(
                slug=nxt["slug"], h1=nxt["h1"]
            )

        canonical = "{site}/blog/{slug}.html".format(site=SITE, slug=post["slug"])
        og_image = "{site}/assets/img/{cover}".format(site=SITE, cover=post["cover"])

        json_ld = json.dumps(
            {
                "@context": "https://schema.org",
                "@type": "BlogPosting",
                "mainEntityOfPage": {"@type": "WebPage", "@id": canonical},
                "headline": post["h1"],
                "description": post["description"],
                "image": [og_image],
                "datePublished": post["date_iso"],
                "dateModified": post["date_iso"],
                "author": {
                    "@type": "Organization",
                    "name": "Shenzhen JiaYu Medical Technology Co., Ltd.",
                    "url": SITE + "/",
                },
                "publisher": {
                    "@type": "Organization",
                    "name": "Shenzhen JiaYu Medical Technology Co., Ltd.",
                    "logo": {
                        "@type": "ImageObject",
                        "url": SITE + "/assets/img/logo.png",
                    },
                },
                "inLanguage": "en",
            },
            ensure_ascii=False,
            indent=2,
        )

        html = HEADER.format(
            title=post["title"],
            description=post["description"],
            canonical=canonical,
            og_image=og_image,
            date_iso=post["date_iso"],
            date_human=post["date_human"],
            read_time=post["read_time"],
            category=post["category"],
            h1=post["h1"],
            cover=post["cover"],
            cover_alt=post["cover_alt"],
            cover_w=post["cover_w"],
            cover_h=post["cover_h"],
            body=post["body"],
            json_ld=json_ld,
            next_link=next_link,
        ) + FOOTER

        path = os.path.join(OUT_DIR, post["slug"] + ".html")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(html)
        print("built", os.path.relpath(path, ROOT))


if __name__ == "__main__":
    build()
