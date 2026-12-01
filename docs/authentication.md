# Sign-in and security

The admin UI is for NRF Digital staff only. Access is checked when someone signs in, and the session that follows is held on the server.

- [Who can sign in](#who-can-sign-in)
- [Sign-in flow](#sign-in-flow)
- [Session](#session)
- [Cookies](#cookies)
- [Sign-out](#sign-out)
- [Local development](#local-development)
- [Protection on every page](#protection-on-every-page)
- [Source files](#source-files)

## Who can sign in

Staff sign in with an Entra ID account. Passing the sign-in is not enough to use the admin. The access token must carry a `upn` (the user's email address) that appears in `ENTRA_ID_TEAM_ADMIN_EMAILS`. The comparison ignores case.

A staff member whose email address is not on the list gets a 403 page, "Contact Nature Restoration Fund digital team for access", and no session is created for them.

The list is set for each environment in [cdp-app-config](https://github.com/DEFRA/cdp-app-config), under `services/nrf-admin-frontend/<environment>/nrf-admin-frontend.env`.

Everyone on the list can use every feature, including deleting quotes and changing base prices. There are no roles.

## Sign-in flow

| Method    | Path             | Purpose             |
| --------- | ---------------- | ------------------- |
| GET       | `/sign-in`       | Start sign-in       |
| GET, POST | `/auth/callback` | Entra ID's response |

1. A request to any page without a valid session is redirected to `/sign-in`.
2. `/sign-in` remembers the page the browser came from, taken from its `Referer` header and falling back to `/`. It then sends the browser to Entra ID. This starts an OpenID Connect authorisation code flow, with PKCE.
3. The staff member signs in. Entra ID sends the browser back to `/auth/callback`.
4. The app exchanges the response for an access token and a refresh token.
5. The app checks the email address against the allowed list, as described above.
6. The app creates a session and sets a cookie that holds only the session's ID.
7. The browser is sent to the page remembered in step 2.

`/auth/callback` receives a GET outside production and a POST in production, because the response mode is `query` in one case and `form_post` in the other (`OIDC_RESPONSE_MODE`).

The app has no client secret. It authenticates to Entra ID with a federated credential: a client assertion that it obtains through the identity pool `AZURE_IDENTITY_POOL_ID`.

The other settings are the app's client ID (`AZURE_CLIENT_ID`) and the address of Entra ID's discovery document (`OIDC_WELL_KNOWN_CONFIGURATION_URL`). The sign-in and end-session addresses are read from that document.

## Session

- The cookie, `userSessionCookie`, holds a session ID and nothing else.
- The session record is in the server-side cache: Redis in production, and in memory otherwise. It holds the staff member's ID, display name and email address, the sign-in hint used at sign-out, and the tokens.
- A session lasts up to four hours by default (`SESSION_COOKIE_TTL` and `SESSION_CACHE_TTL`). The cookie is renewed on each request, and a token refresh starts the four hours again.
- On every request the app checks that the access token is still valid, and replaces it using the refresh token when it has run out.
- If the token cannot be refreshed, the session is dropped and the cookie is cleared. The request in hand still completes. The next request is sent to the sign-in page.

## Cookies

The service sets four cookies:

| Cookie                                  | What it holds                                                                                                                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `userSessionCookie`                     | The session ID. See [Session](#session)                                                                                                                                                                                         |
| `csrfToken`                             | The secret that the hidden `csrfToken` field of each form must match. See [Protection on every page](#protection-on-every-page)                                                                                                 |
| `hapi-auth-oidc`                        | The PKCE verifier and state of the sign-in in progress. It is set by `/sign-in` and cleared when `/auth/callback` succeeds                                                                                                      |
| `admin-session` (`SESSION_COOKIE_NAME`) | What has to survive a redirect: the page to return to after sign-in, and the values and errors of a rejected form. It is encrypted. A value small enough to fit is kept in the cookie itself, a larger one in the session cache |

`userSessionCookie` and `admin-session` last up to four hours (`SESSION_COOKIE_TTL`). The other two are given no expiry.

## Sign-out

| Method | Path        | Purpose  |
| ------ | ----------- | -------- |
| GET    | `/sign-out` | Sign out |

"Sign out" is the last item in the header navigation.

1. The sign-out is recorded as an audit event.
2. The session is removed from the cache and the cookie is cleared. This happens first, so a failure in the next step cannot leave the staff member signed in.
3. The app reads the discovery document and sends the browser to Entra ID's end-session address, which signs the staff member out of Entra ID as well. Entra ID then returns the browser to `APP_BASE_URL`.
4. If the discovery document cannot be read, the browser is sent to the home page instead.

Sign-in and sign-out are audit events in the `admin` category, recorded through `@defra/cdp-auditing` with the staff member's ID and email address. `AUDIT_ENABLED` switches auditing off. It is on outside tests.

## Local development

- `DISABLE_AUTH=true` switches sign-in off completely. The app then treats every request as coming from one fixed staff member, "Local Dev User" (`local-dev@example.com`), and the API routes accept requests without their bearer token. The meta-repo's local stack sets this. It is for local development only. The `userSessionCookie` and `hapi-auth-oidc` cookies are then never set.
- With sign-in switched on, `AZURE_CREDENTIALS_ENABLE_MOCKING` (on outside production by default) makes the app use a mock provider in place of the real federated credential.

## Protection on every page

- **Sign-in is the default.** Every route requires a session unless it opts out. Three routes do: `/health`, `/sign-in` and `/auth/callback`. The API routes use the bearer token instead, see [api.md](./api.md).
- **CSRF.** Every form includes a hidden `csrfToken` field, which `@hapi/crumb` checks on POST against the `csrfToken` cookie. A POST that does not match is refused with a 403. The check is skipped for `/auth/callback`, which Entra ID posts to, and for `/api/*` and `/upload-and-scan/*`, which are not browser forms.
- **Security headers.** Every response carries a one-year HSTS policy, `X-Content-Type-Options: nosniff`, a header that forbids framing, `Permissions-Policy`, `Referrer-Policy` and the `Cross-Origin-*` headers.
- **Content Security Policy.** Scripts, styles, fonts, images and connections are allowed from the app's own origin only, plus one exception: the hash of GOV.UK Frontend's inline script. The pages cannot be framed.

The plugins that provide these are registered in [`src/server/server.js`](../src/server/server.js).

## Source files

- [src/server/plugins/oidc-auth-plugin.js](../src/server/plugins/oidc-auth-plugin.js): the OpenID Connect settings
- [src/server/plugins/session-cookie.js](../src/server/plugins/session-cookie.js): the session cookie and its checks
- [src/server/routes/auth/](../src/server/routes/auth/): sign-in, sign-out and the callback
- [src/server/common/helpers/save-user-session.js](../src/server/common/helpers/save-user-session.js): what a session holds
- [src/server/common/helpers/csrf.js](../src/server/common/helpers/csrf.js): CSRF
- [src/server/plugins/security-headers.js](../src/server/plugins/security-headers.js) and [content-security-policy.js](../src/server/plugins/content-security-policy.js): the headers
- [src/server/common/helpers/auditing/](../src/server/common/helpers/auditing/): the audit events
