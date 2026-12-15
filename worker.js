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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Canonical host: force www (both http and https arrive here as https at Cloudflare edge).
    if (url.hostname === 'jyyada.com') {
      url.hostname = 'www.jyyada.com';
      return Response.redirect(url.toString(), 301);
    }

    // Browsers never send the URL fragment to the server, so legacy #anchors
    // cannot be detected server-side. Keep the map above for reference only.

    // /news was never a page on this site, but Bing indexed it under the old
    // site title. Send it to the news-like content (the blog) with a 301 so
    // the stale URL stops 404-ing and its signals merge into /blog.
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
