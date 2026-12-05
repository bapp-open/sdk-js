// Helpers for a page that BAPP opens in an iframe with a signed embed token.
//
// Nothing here verifies the token: verification belongs on your server
// (see "@bapp/auto-api-client/server"). The page only reads the token from its own
// address, hands it to its server, and asks the parent dialog to close.

/**
 * Reads the embed token from the page address and removes it from there.
 *
 * Looks first in the fragment (after `#`, parsed as URL search parameters),
 * then in the query string. The parameter is removed from both places, the
 * rest of the address is kept, an empty fragment is dropped, and the address
 * is replaced in the history (`history.replaceState`) so the token does not
 * stay in the address bar, the history or a copied link.
 *
 * Returns `null`, without touching the history, when the parameter is absent.
 */
export function readTokenFromLocation(param = "session"): string | null {
  const url = new URL(window.location.href);

  const fragment = new URLSearchParams(url.hash.replace(/^#/, ""));
  const inFragment = fragment.has(param);
  const inQuery = url.searchParams.has(param);
  if (!inFragment && !inQuery) return null;

  const token = (inFragment ? fragment.get(param) : null) || url.searchParams.get(param) || null;

  if (inFragment) {
    fragment.delete(param);
    url.hash = fragment.toString();
  }
  if (inQuery) url.searchParams.delete(param);

  window.history.replaceState(window.history.state, "", url.href);
  return token;
}

/**
 * Asks the BAPP dialog around this iframe to close.
 *
 * Posts `{ type: "bapp:close", refresh }` to the parent window; with
 * `refresh: true` BAPP reloads the data of the application that opened the
 * dialog. BAPP accepts the message only from this frame and its origin. Pass
 * the BAPP origin as `targetOrigin` when you know it. Does nothing when the
 * page is not inside a frame.
 */
export function requestClose(opts: { refresh?: boolean; targetOrigin?: string } = {}): void {
  const parent = window.parent;
  if (!parent || parent === window) return;
  parent.postMessage({ type: "bapp:close", refresh: opts.refresh === true }, opts.targetOrigin ?? "*");
}
