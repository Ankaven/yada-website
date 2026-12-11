/**
 * OAuth helper for Decap CMS + GitHub, deployed as a Cloudflare Worker.
 *
 * Decap CMS cannot talk to GitHub directly from the browser — it needs a small
 * server-side step to exchange the login code for an access token. This Worker
 * is that step. It is free on Cloudflare's Workers plan.
 *
 * SETUP (about 10 minutes)
 * ------------------------
 * 1. Create a GitHub OAuth App
 *    https://github.com/settings/developers  ->  "New OAuth App"
 *      Application name:        YADA website admin
 *      Homepage URL:            https://www.jyyada.com
 *      Authorization callback:  https://YOUR-WORKER.workers.dev/callback
 *    Copy the Client ID and generate a Client secret.
 *
 * 2. Deploy this Worker
 *    - Cloudflare dashboard -> Workers & Pages -> Create -> Worker
 *    - Paste this file as the code, Deploy
 *    - Settings -> Variables and Secrets, add:
 *        GITHUB_CLIENT_ID      (your Client ID)
 *        GITHUB_CLIENT_SECRET  (your Client secret — add as "Secret")
 *        ALLOWED_ORIGIN        https://www.jyyada.com
 *    - Note the Worker URL, e.g. https://yada-cms-auth.yourname.workers.dev
 *
 * 3. Put that URL into admin/config.yml as `base_url`
 *
 * 4. Make sure the GitHub account you sign in with has write access
 *    to the repository named in admin/config.yml.
 */

const AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const TOKEN_URL = 'https://github.com/login/oauth/access_token';

function html(body, status) {
  return new Response(body, {
    status: status || 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = env.ALLOWED_ORIGIN || '*';

    // Step 1 — Decap CMS opens /auth; we send the user to GitHub.
    if (url.pathname === '/auth') {
      const params = new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        redirect_uri: url.origin + '/callback',
        scope: 'repo,user',
        state: url.searchParams.get('state') || ''
      });
      return Response.redirect(AUTHORIZE_URL + '?' + params.toString(), 302);
    }

    // Step 2 — GitHub sends the user back here with ?code=...
    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      if (!code) return html('Missing code parameter.', 400);

      const tokenRes = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code: code,
          redirect_uri: url.origin + '/callback'
        })
      });

      const data = await tokenRes.json();
      if (!data.access_token) {
        return html('GitHub did not return a token: ' + JSON.stringify(data), 400);
      }

      // Hand the token back to the CMS window that opened the login.
      const message = JSON.stringify({ token: data.access_token, provider: 'github' });
      const page =
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Signing in…</title></head><body>' +
        '<p>Signing you in…</p>' +
        '<script>' +
        'window.addEventListener("message", function (e) {' +
        '  if (e.data === "authorizing:github") { window.opener.postMessage(' + JSON.stringify(message) + ', ' + JSON.stringify(origin) + '); }' +
        '}, false);' +
        'window.opener.postMessage("authorizing:github", ' + JSON.stringify(origin) + ');' +
        '</script></body></html>';

      return html(page);
    }

    return html('Not found', 404);
  }
};
