// Lightweight Worker for the YADA static site.
// Workers Static Assets does not read Pages' _redirects / _headers files,
// so this script recreates both: canonical-host redirect + security headers.

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
};

// Old single-page anchors that moved to dedicated product pages.
const LEGACY = {
  '/products.html#dental-floss': '/products/dental-floss.html',
  '/products.html#floss-picks': '/products/floss-picks.html',
  '/products.html#interdental-brushes': '/products/interdental-brushes.html',
  '/products.html#whitening-strips': '/products/whitening-strips.html',
  '/products.html#toothbrushes': '/products/toothbrushes.html',
  '/products.html#mouthwash': '/products/mouthwash.html',
  '/products.html#clinic-consumables': '/products/clinic-consumables.html',
};

// ---------------------------------------------------------------------------
// Enquiry form endpoint
//
// POST /api/enquiry  { name, company, email, country, product, volume, message }
// The static form used to open the visitor's own mail app via mailto:, which
// silently loses enquiries from people without a configured mail client (web
// Gmail, many phones). The Worker now accepts the submission and sends it to
// the sales inbox through Resend.
//
// Secrets (Cloudflare dashboard -> Workers & Pages -> yada-website -> Settings
// -> Variables and Secrets):
//   RESEND_API_KEY   re_xxx  (Resend API key, "Sending access")
//   ENQUIRY_TO       optional, defaults to wendy@jyyada.com
//   ENQUIRY_FROM     optional, defaults to "YADA Website <website@jyyada.com>"
//                     (must be on a domain verified in Resend)
// ---------------------------------------------------------------------------
const ENQUIRY_TO_DEFAULT = 'wendy@jyyada.com';
const ENQUIRY_FROM_DEFAULT = 'YADA Website <website@jyyada.com>';

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Simple in-memory rate limit (per Worker isolate).
// Blunt but effective against form-spam bots: at most 5 submissions per IP
// per 10 minutes. Resets when the isolate restarts — fine for a B2B form.
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const rateBuckets = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  let bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.start > RATE_LIMIT_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    rateBuckets.set(ip, bucket);
  }
  bucket.count += 1;
  if (rateBuckets.size > 5000) rateBuckets.clear(); // guard against unbounded growth
  return bucket.count > RATE_LIMIT_MAX;
}

async function handleEnquiry(request, env) {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'method not allowed' }, 405);
  }

  // Only accept submissions that come from our own pages
  // (blocks random scripts posting directly from other sites).
  const origin = request.headers.get('Origin') || '';
  const allowedOrigin = (env && env.ENQUIRY_ORIGIN) || 'https://www.jyyada.com';
  if (origin && origin !== allowedOrigin) {
    return jsonResponse({ ok: false, error: 'forbidden origin' }, 403);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (isRateLimited(ip)) {
    return jsonResponse({ ok: false, error: 'too many requests' }, 429);
  }

  let data;
  try {
    data = await request.json();
  } catch (e) {
    return jsonResponse({ ok: false, error: 'invalid json' }, 400);
  }

  const clean = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 500);
  const name = clean(data.name, 120);
  const company = clean(data.company, 160);
  const email = clean(data.email, 200);
  const country = clean(data.country, 120);
  const product = clean(data.product, 160);
  const volume = clean(data.volume, 120);
  const message = clean(data.message, 5000);

  // Same rules as the browser-side validators.
  if (name.length < 2 || company.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 10) {
    return jsonResponse({ ok: false, error: 'missing or invalid fields' }, 400);
  }

  // Simple honeypot: bots fill every field.
  if (clean(data.website, 200)) {
    return jsonResponse({ ok: true });
  }

  const apiKey = env && env.RESEND_API_KEY;
  if (!apiKey) {
    return jsonResponse({ ok: false, error: 'email service not configured' }, 503);
  }

  const to = (env && env.ENQUIRY_TO) || ENQUIRY_TO_DEFAULT;
  const from = (env && env.ENQUIRY_FROM) || ENQUIRY_FROM_DEFAULT;

  const rows = [
    ['Name', name],
    ['Company', company],
    ['Email', email],
    ['Country / Market', country || '-'],
    ['Product interest', product || '-'],
    ['Estimated order volume', volume || '-'],
  ];
  const html =
    '<h2>New enquiry from jyyada.com</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' +
    rows
      .map(
        (r) =>
          '<tr><td style="border:1px solid #ddd;background:#f7f7f7;font-weight:bold">' +
          escapeHtml(r[0]) +
          '</td><td style="border:1px solid #ddd">' +
          escapeHtml(r[1]) +
          '</td></tr>'
      )
      .join('') +
    '</table>' +
    '<p style="font-family:Arial,sans-serif;font-size:14px"><strong>Message:</strong><br>' +
    escapeHtml(message).replace(/\r?\n/g, '<br>') +
    '</p>';

  const text =
    rows.map((r) => r[0] + ': ' + r[1]).join('\n') + '\n\nMessage:\n' + message;

  const subject = 'Website enquiry — ' + company + ' (' + name + ')';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: from,
        to: [to],
        reply_to: email,
        subject: subject,
        text: text,
        html: html,
      }),
    });

    if (!res.ok) {
      let detail = '';
      try {
        detail = await res.text();
      } catch (e) { /* ignore */ }
      return jsonResponse({ ok: false, error: 'email provider error', detail: detail.slice(0, 300) }, 502);
    }

    return jsonResponse({ ok: true });
  } catch (e) {
    return jsonResponse({ ok: false, error: 'network error' }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Canonical host: force www (both http and https arrive here as https at Cloudflare edge).
    if (url.hostname === 'jyyada.com') {
      url.hostname = 'www.jyyada.com';
      return Response.redirect(url.toString(), 301);
    }

    // Enquiry form submission (handled before the static assets).
    if (url.pathname === '/api/enquiry') {
      return handleEnquiry(request, env);
    }

    // Browsers never send the URL fragment to the server, so legacy #anchors
    // cannot be detected server-side. Keep the map above for reference only.

    // /news was never a page on this site, but Bing indexed it under the old
    // site title. Send it to the news-like content (the blog) with a 301 so
    // the stale URL stops 404-ing and its signals merge into /blog.
    // Japanese moved from /ja/ to the ISO country code /jp/. Keep every old
    // /ja/ URL working with a permanent redirect (search signals merge).
    if (url.pathname === '/ja' || url.pathname.startsWith('/ja/')) {
      const target = new URL('/jp' + url.pathname.slice(3) + (url.pathname === '/ja' ? '/' : ''), url.origin);
      target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }

    if (url.pathname === '/news' || url.pathname === '/news/') {
      const target = new URL('/blog', url.origin);
      target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }

    const response = await env.ASSETS.fetch(request);
    // Clone so headers are mutable (asset responses are immutable).
    const headers = new Headers(response.headers);

    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      headers.set(key, value);
    }

    const path = url.pathname;
    if (path.startsWith('/admin/')) {
      headers.set('X-Robots-Tag', 'noindex, nofollow');
      headers.set('Cache-Control', 'no-store');
    } else if (path.startsWith('/assets/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (path.endsWith('.html') || path === '/') {
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
