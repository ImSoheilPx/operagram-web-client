/**
 * Everything that points this client at a self-hosted operagram-server
 * instead of Telegram's own infrastructure. Imported by the two places that
 * would otherwise each carry their own copy of it: dcConfigurator (where to
 * connect) and rsaKeysManager (whose key the handshake is encrypted to).
 *
 * Set by scripts/operagram-web.ps1, which writes .env.local -- the file Vite
 * reads after .env and git ignores, so pointing a checkout at a different
 * server never shows up as a local modification.
 */

/**
 * Whether this build is the one embedded in operagram-server, which serves
 * the page itself (`node scripts/operagram-web.mjs embed`). It then needs
 * nothing configured: the server is whoever served the page, and the RSA key
 * is read from that server when the client starts (see OPERAGRAM_RSA_MODULUS).
 */
export const OPERAGRAM_EMBEDDED = import.meta.env.VITE_OPERAGRAM_EMBEDDED === 'true';

/**
 * The one address of the whole backend.
 *
 * operagram-server serves MTProto over TCP and MTProto-over-WebSocket
 * (`/apiws*`) on a single host:port, so unlike Telegram there is no per-DC
 * address to derive -- DC ids 1..5 all resolve here, which is what the
 * desktop and Android forks do too (and why the server ships with
 * TELESRV_STRICT_DC_CHECK off).
 *
 * `location.host` also in a worker: a worker's location is its script's URL,
 * which is the server's own origin.
 */
export const OPERAGRAM_SERVER = OPERAGRAM_EMBEDDED ?
  location.host :
  import.meta.env.VITE_OPERAGRAM_SERVER || 'operagram.nightwolf.shop';

/**
 * Follows the page's own protocol rather than being configurable: a browser
 * refuses mixed content, so an https-served client can only ever reach a
 * server that terminates TLS itself or sits behind a reverse proxy, and an
 * http-served one can only reach a plaintext port.
 */
export const OPERAGRAM_SECURE = location.protocol === 'https:';

/** Base of the server's plain HTTP side: `/operagram/server-info`, `/operagram/server-icon`. */
export const OPERAGRAM_SERVER_URL = `${OPERAGRAM_SECURE ? 'https' : 'http'}://${OPERAGRAM_SERVER}`;

/**
 * The server's RSA public key, as the modulus/exponent pair rsaKeysManager
 * derives a fingerprint from.
 *
 * Baked in at build time on purpose, for a client served from somewhere else
 * (the dev server, a CDN). The server does expose its own key at
 * `GET /operagram/server-info`, but that endpoint is plain HTTP, so trusting
 * it at runtime would let anything able to MITM it substitute a key and read
 * the handshake -- the same reason the server's identity refresh deliberately
 * applies only name/description/icon from there and never the key.
 *
 * The embedded build (OPERAGRAM_EMBEDDED) does read it at runtime, and that is
 * no weaker: the page, and with it every line of this code, came from that same
 * server over that same connection, so anyone able to substitute the key could
 * as well have substituted the page. Over https neither can be tampered with.
 *
 * Re-derive after regenerating the server's key (data/server_rsa.pem):
 *   curl -s http://<server>/operagram/server-info
 *   # then, from the rsa_public_key_pem field:
 *   node -e "const c=require('crypto');console.log(Buffer.from(c.createPublicKey(process.argv[1]).export({format:'jwk'}).n,'base64url').toString('hex'))" "<pem>"
 */
export const OPERAGRAM_RSA_MODULUS = import.meta.env.VITE_OPERAGRAM_RSA_MODULUS ||
  'cf04f46212389039510b5140cd5eb038ce7f25341e052f2d99a57de3c16a7c44a2f7327281123ce06932fe80b1ef61851baddf7cdcfb04fd386e6a0bc4d4354353c64c0a09123e93fdd519dec83bc8d990a07bf8390817c7b20e216a6a44a6bd40b522e4f4fed55032800c8bd5138904c9558a57a405da2be4e1c1526907b40d1ca81185e51730b446283f0abad61372ee97d31fef0ed88a43aa3374e921e9083454e09fe85c363ef25c4cb51b22930f8e5c58968fe99c1c2877c5e476a0daba5d5efba5ec8855b3ccf08b5384112f0ac735b812264ad39fe4d7ae24418632a3160e4f9d94f778f05e7bcacc8ea0cdaf7fef64048134888c860d508dc56224e1';

export const OPERAGRAM_RSA_EXPONENT = '010001';

/**
 * Where the version line in the menu leads, the same repository the desktop
 * and Android clients open from their settings.
 */
export const OPERAGRAM_REPO_URL = 'https://github.com/ImSoheilPx/operagram-server';

/** Public links are shared through the server host, independently of the web app host. */
export const OPERAGRAM_PUBLIC_LINK_PREFIX = (import.meta.env.VITE_OPERAGRAM_PUBLIC_URL || 'https://operagram.nightwolf.shop').replace(/\/+$/, '') + '/';
export const OPERAGRAM_PUBLIC_LINK_LABEL = OPERAGRAM_PUBLIC_LINK_PREFIX.replace(/^https?:\/\//, '');

/*
 * Links to the objects of the server this client talks to.
 *
 * An OwpenGram server is not Telegram: a t.me link names an object on Telegram's network, and the
 * other OwpenGram clients send one to the Telegram account. A link the client builds to an object of
 * this server (a username, an invite, a message, a sticker set ...) is `oprag://<link host>/<path>`
 * instead, the path being the one t.me would carry - what the desktop client's `SameServerLink`
 * builds. The link host is the host of the server's `me_url_prefix` (help.getConfig); a server
 * that leaves it at t.me gets t.me links, as there is no host to name.
 *
 * Links that are about Telegram itself (BotFather, the FAQ, Premium) stay t.me: only what the client
 * builds for an object of this server comes from here.
 *
 * The web client reaches one server, the one it is configured for (`@config/operagram`), whichever
 * account it shows, so the host is one for the page; it is kept in localStorage so that what renders
 * before help.getConfig answers already knows it.
 */

export const OWPG_PROTOCOL = 'oprag:';

const publicOrigin = new URL(OPERAGRAM_PUBLIC_LINK_PREFIX).origin;

const TELEGRAM_LINK_HOSTS = new Set(['t.me', 'telegram.me', 'telegram.dog']);
const STORAGE_KEY = 'owpg_link_host';

let linkHost = readStoredLinkHost();

function readStoredLinkHost() {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch(err) {
    // * a worker has no localStorage: it learns the host from its own help.getConfig
    return '';
  }
}

/** The bare host (and port) of a `me_url_prefix`, or '' for Telegram's own or none */
export function getLinkHostFromMeUrlPrefix(prefix: string) {
  const withoutScheme = (prefix || '').trim().replace(/^[a-z][a-z\d+\-.]*:\/\//i, '');
  const host = withoutScheme.split(/[/?#]/)[0].toLowerCase();

  return !host || TELEGRAM_LINK_HOSTS.has(host) ? '' : host;
}

export function setOwpengramLinkHost(host: string) {
  host = (host || '').toLowerCase();
  if(host === linkHost) {
    return;
  }

  linkHost = host;
  try {
    if(host) localStorage.setItem(STORAGE_KEY, host);
    else localStorage.removeItem(STORAGE_KEY);
  } catch(err) {}
}

/** Takes the link host from help.getConfig's answer */
export function applyServerConfigLinkHost(config: {me_url_prefix?: string}) {
  if(config && config.me_url_prefix !== undefined) {
    setOwpengramLinkHost(getLinkHostFromMeUrlPrefix(config.me_url_prefix));
  }
}

/** The server's link host, '' when its links are t.me ones */
export function getOwpengramLinkHost() {
  return linkHost;
}

/** What a link to the server starts with: `oprag://<host>/`, or `https://t.me/` (`t.me/` without the scheme) */
export function getServerLinkPrefix(withScheme = true) {
  return linkHost ? `oprag://${linkHost}/` :
    (withScheme ? OPERAGRAM_PUBLIC_LINK_PREFIX : OPERAGRAM_PUBLIC_LINK_PREFIX.replace(/^https?:\/\//, ''));
}

/**
 * The link to an object of this server, by the path a t.me link would have: `durov`, `+hash`,
 * `addstickers/<set>`, `c/<channel>/<post>`
 */
export function getServerLink(path: string) {
  return getServerLinkPrefix() + (path || '').replace(/^\/+/, '');
}

/** The same link as it is shown: an owpg one whole, a t.me one without `https://` */
export function getServerLinkLabel(path: string) {
  return getServerLinkPrefix(false) + (path || '').replace(/^\/+/, '');
}

/** Whether a parsed url is an `oprag://` one (of any server) */
export function isOwpgUrl(url: URL) {
  return url?.protocol === OWPG_PROTOCOL;
}

function isLinkHostOf(url: URL) {
  if(!linkHost) {
    return false;
  }

  return url.host.toLowerCase() === linkHost;
}

/**
 * Whether a parsed url names an object of this server: `oprag://<link host>/...`, or the server's own
 * `https://<link host>/...` that its invite links come as. Never one that hides a login.
 */
export function isServerLinkUrl(url: URL) {
  if(!url || url.username || url.password) {
    return false;
  }

  if(!['http:', 'https:', OWPG_PROTOCOL].includes(url.protocol)) {
    return false;
  }

  return url.origin === publicOrigin || isLinkHostOf(url);
}
