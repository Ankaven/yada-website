/**
 * OAuth helper for Decap CMS + GitHub — running as a Cloudflare Worker.
 *
 * Live at: https://yada-cms-auth.15429502.workers.dev
 *   /auth     -> redirects the browser to GitHub's consent screen
 *   /callback -> exchanges the one-time code for an access token and hands it
 *                back to the CMS window that opened the popup
 *
 * Credentials are inlined below so the Worker works regardless of how the
 * dashboard variable bindings behave. The client secret of an OAuth App only
 * identifies this app; rotate it in GitHub if it leaks (Settings -> Developer
 * settings -> OAuth Apps -> YADA CMS -> Generate a new client secret), then
 * update CLIENT_SECRET here and redeploy.
 *
 * To redeploy: Cloudflare dashboard -> Workers & Pages -> yada-cms-auth ->
 * Edit code -> paste this file -> Deploy.
 */

const AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const TOKEN_URL = 'https://github.com/login/oauth/access_token';

const CLIENT_ID = 'Ov23liWTMXZMDE6u7nWG';
const CLIENT_SECRET = 'e66817a379fa6382bffff0ad7f99bf73f064844c';
const ALLOWED_ORIGIN = 'https://www.jyyada.com';

function html(body, status) {
  return new Response(body, {
    status: status || 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Environment variables win when present; inlined values are the fallback.
    const origin = (env && env.ALLOWED_ORIGIN) || ALLOWED_ORIGIN;
    const clientId = (env && env.GITHUB_CLIENT_ID) || CLIENT_ID;
    const clientSecret = (env && env.GITHUB_CLIENT_SECRET) || CLIENT_SECRET;

    // Step 1 — the CMS opens this in a popup; send the user to GitHub.
    if (url.pathname === '/auth') {
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: url.origin + '/callback',
        scope: 'repo,user',
        state: url.searchParams.get('state') || ''
      });
      return Response.redirect(AUTHORIZE_URL + '?' + params.toString(), 302);
    }

    // Step 2 — GitHub redirects back here with ?code=...
    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      if (!code) return html('Missing code parameter.', 400);

      const tokenRes = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code: code,
          redirect_uri: url.origin + '/callback'
        })
      });

      const data = await tokenRes.json();
      if (!data.access_token) {
        return html('GitHub did not return a token: ' + JSON.stringify(data), 400);
      }

      // Step 3 — hand the token to the CMS window that opened this popup.
      const message = JSON.stringify({ token: data.access_token, provider: 'github' });
      const page =
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Signing in...</title></head><body>' +
        '<p>Signing you in...</p>' +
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
