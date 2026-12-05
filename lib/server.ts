/**
 * `@bapp/auto-api-client/server`: embed token verification and signed flow webhooks.
 *
 * Server-side only. Uses nothing but WebCrypto (`globalThis.crypto.subtle`) and
 * `fetch`, so it runs on Node 20+ and on other runtimes that provide both.
 *
 * `verifyEmbedToken` checks a `bapp-embed+jwt` page token (ES256) against the
 * JWKS published at `{issuer}/.well-known/jwks.json`; `issuer` is the API address
 * of the platform that signed it (default `DEFAULT_ISSUER`). `signFlowWebhook` /
 * `sendFlowWebhook` sign and send a flow webhook with an HMAC-SHA256 shared secret.
 *
 * ```ts
 * import { verifyEmbedToken } from "@bapp/auto-api-client/server";
 *
 * const claims = await verifyEmbedToken(token, {
 *   audience: "https://editor.example.com",
 *   tenants: ["42"],
 *   issuer: "https://bapp.example.com/api",
 * });
 * claims.tenant, claims.sub, claims.data;
 * ```
 */
/** The API address of the public BAPP platform: the default issuer. */
export const DEFAULT_ISSUER = "https://panel.bapp.ro/api";

export const ANY_TENANT: readonly string[] = Object.freeze(["*"]);
export const EMBED_TOKEN_TYP = "bapp-embed+jwt";
const JWKS_PATH = "/.well-known/jwks.json";
const JWKS_TTL = 300;
const JWKS_REFETCH_INTERVAL = 60;
const HTTP_TIMEOUT_MS = 10_000;
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
const SEGMENT = /^[A-Za-z0-9_-]+$/;
const SIGNATURE = /^[A-Za-z0-9_-]*$/;

export type EmbedErrorCode =
  | "malformed"
  | "unsupported_alg"
  | "bad_typ"
  | "unknown_kid"
  | "bad_signature"
  | "expired"
  | "not_yet_valid"
  | "bad_issuer"
  | "bad_audience"
  | "bad_tenant"
  | "replayed"
  | "jwks_unavailable";

/** A token was refused; `code` says why. */
export class EmbedVerifyError extends Error {
  readonly code: EmbedErrorCode;

  constructor(code: EmbedErrorCode) {
    super(code);
    this.name = "EmbedVerifyError";
    this.code = code;
  }
}

export interface EmbedClaims {
  tenant: string;
  sub: string | null;
  email: string | null;
  emailVerified: boolean;
  data: Record<string, unknown> | null;
  jti: string;
  exp: number;
}

/**
 * A public key from a JWKS document; only EC P-256 keys (`x`, `y`) are used.
 * Declared here so that the types do not depend on the DOM library.
 */
export interface EmbedJwk {
  kty?: string;
  crv?: string;
  x?: string;
  y?: string;
  kid?: string;
  alg?: string;
  use?: string;
}

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Own property only: a JSON key such as `__proto__` never reaches the prototype. */
function own(obj: JsonObject, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function stripSlashes(value: string): string {
  return value.replace(/\/+$/, "");
}

function b64urlDecode(value: string) {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

const utf8 = new TextEncoder();

// Bytes backed by a plain ArrayBuffer, as WebCrypto and fetch want them (inferred, so
// it is `Uint8Array<ArrayBuffer>` on TypeScript 5.9+ and `Uint8Array` before).
type Bytes = ReturnType<typeof b64urlDecode>;

function toHex(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}

function randomKey(): string {
  return toHex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

function usableKey(jwk: unknown, kid: string): jwk is EmbedJwk {
  if (!isObject(jwk) || own(jwk, "kid") !== kid) return false;
  if (own(jwk, "kty") !== "EC" || own(jwk, "crv") !== "P-256") return false;
  if (own(jwk, "alg") !== undefined && own(jwk, "alg") !== "ES256") return false;
  if (own(jwk, "use") !== undefined && own(jwk, "use") !== "sig") return false;
  for (const coordinate of ["x", "y"]) {
    const value = own(jwk, coordinate);
    if (typeof value !== "string" || !SEGMENT.test(value)) return false;
    try {
      if (b64urlDecode(value).length !== 32) return false;
    } catch {
      return false;
    }
  }
  return true;
}

function findKey(jwks: unknown, kid: string): EmbedJwk | null {
  const keys = isObject(jwks) ? own(jwks, "keys") : undefined;
  if (!Array.isArray(keys)) return null;
  for (const jwk of keys) if (usableKey(jwk, kid)) return jwk;
  return null;
}

async function defaultFetchJwks(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(HTTP_TIMEOUT_MS) });
  if (response.status !== 200) throw new Error(`JWKS answered HTTP ${response.status}`);
  return response.json();
}

interface CacheEntry {
  fetchedAt: number;
  document: JsonObject;
}

/**
 * Per-issuer JWKS cache: entries live 300 s; an unknown `kid` refetches at most
 * once every 60 s, whether that refetch succeeds or not. A failed fetch leaves
 * the existing entry in place. Concurrent lookups share one fetch per URL.
 *
 * `fetchJwks(url)` resolves to the JWKS document; the default is a GET with a
 * 10 s timeout that accepts only HTTP 200.
 */
export class JwksCache {
  private readonly fetchJwks: (url: string) => Promise<unknown>;
  private readonly entries = new Map<string, CacheEntry>();
  private readonly pending = new Map<string, Promise<JsonObject>>();
  private readonly refetchedAt = new Map<string, number>();

  constructor(fetchJwks?: (url: string) => Promise<unknown>) {
    this.fetchJwks = fetchJwks ?? defaultFetchJwks;
  }

  private async fetchDocument(url: string, now: number): Promise<JsonObject> {
    let document: unknown;
    try {
      document = await this.fetchJwks(url);
    } catch {
      throw new EmbedVerifyError("jwks_unavailable");
    }
    if (!isObject(document) || !Array.isArray(own(document, "keys"))) {
      throw new EmbedVerifyError("jwks_unavailable");
    }
    this.entries.set(url, { fetchedAt: now, document });
    return document;
  }

  /** One fetch per URL at a time: a caller that arrives while one runs awaits it. */
  private load(url: string, now: number): Promise<JsonObject> {
    let promise = this.pending.get(url);
    if (promise === undefined) {
      promise = this.fetchDocument(url, now).finally(() => this.pending.delete(url));
      this.pending.set(url, promise);
    }
    return promise;
  }

  /** The JWK for `kid` from `{issuer}/.well-known/jwks.json` (`now` in Unix seconds). */
  async keyFor(issuer: string, kid: string, now: number): Promise<EmbedJwk> {
    const url = stripSlashes(issuer) + JWKS_PATH;
    const entry = this.entries.get(url);
    let document: JsonObject;
    let fetchedAt: number;
    if (entry === undefined || now - entry.fetchedAt >= JWKS_TTL) {
      document = await this.load(url, now);
      fetchedAt = now;
    } else {
      ({ document, fetchedAt } = entry);
    }
    let key = findKey(document, kid);
    if (key === null) {
      // The kid comes from the token, before its signature is checked: a failed
      // refetch counts too, so a burst of random kids costs one fetch per 60 s.
      const inFlight = this.pending.get(url);
      const lastTry = Math.max(fetchedAt, this.refetchedAt.get(url) ?? -Infinity);
      if (inFlight !== undefined) {
        key = findKey(await inFlight, kid);
      } else if (now - lastTry >= JWKS_REFETCH_INTERVAL) {
        this.refetchedAt.set(url, now);
        key = findKey(await this.load(url, now), kid);
      }
    }
    if (key === null) throw new EmbedVerifyError("unknown_kid");
    return { ...key };
  }
}

const DEFAULT_CACHE = new JwksCache();

export interface VerifyEmbedTokenOptions {
  /** The origin of the page that received the token (`aud`), e.g. `https://editor.example.com`. */
  audience: string;
  /** Tenant ids accepted (strings), or `ANY_TENANT`. An empty array accepts none. */
  tenants: readonly string[];
  /** The API address of the platform that signed the token (default `DEFAULT_ISSUER`). */
  issuer?: string;
  /** A JWKS document to use instead of fetching one (no network). */
  jwks?: { keys: EmbedJwk[] };
  /** The JWKS cache (default: one shared per process). */
  cache?: JwksCache;
  /** Current Unix time in seconds (default: now). */
  now?: number;
  /** Clock tolerance in seconds for `exp` / `nbf` (default 60). */
  leeway?: number;
  /** Called last with the token id; returning false refuses the token as `replayed`. */
  onJti?: (jti: string, exp: number) => boolean | Promise<boolean>;
}

interface ParsedToken {
  header: JsonObject;
  payload: JsonObject;
  signature: Bytes;
  signingInput: Bytes;
}

function parseToken(token: unknown): ParsedToken {
  if (typeof token !== "string") throw new EmbedVerifyError("malformed");
  const parts = token.split(".");
  if (parts.length !== 3) throw new EmbedVerifyError("malformed");
  const [headerB64, payloadB64, signatureB64] = parts;
  if (!SEGMENT.test(headerB64) || !SEGMENT.test(payloadB64) || !SIGNATURE.test(signatureB64)) {
    throw new EmbedVerifyError("malformed");
  }
  let header: unknown;
  let payload: unknown;
  let signature: Bytes;
  try {
    const text = new TextDecoder("utf-8", { fatal: true });
    header = JSON.parse(text.decode(b64urlDecode(headerB64)));
    payload = JSON.parse(text.decode(b64urlDecode(payloadB64)));
    signature = b64urlDecode(signatureB64);
  } catch {
    throw new EmbedVerifyError("malformed");
  }
  if (!isObject(header) || !isObject(payload)) throw new EmbedVerifyError("malformed");
  return { header, payload, signature, signingInput: utf8.encode(`${headerB64}.${payloadB64}`) };
}

async function signatureIsValid(jwk: EmbedJwk, signature: Bytes, input: Bytes) {
  try {
    const key = await globalThis.crypto.subtle.importKey(
      "jwk",
      { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y },
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    return await globalThis.crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      signature,
      input,
    );
  } catch {
    return false;
  }
}

/**
 * Verify a `bapp-embed+jwt` token and return its claims.
 *
 * Rejects with `EmbedVerifyError` (its `code` is the reason), or with `TypeError`
 * when `tenants` is not an array.
 */
export async function verifyEmbedToken(
  token: string,
  options: VerifyEmbedTokenOptions,
): Promise<EmbedClaims> {
  const { tenants, audience } = options;
  if (!Array.isArray(tenants)) {
    throw new TypeError("tenants must be an array of tenant ids or ANY_TENANT");
  }
  if (typeof audience !== "string") throw new TypeError("audience must be a string");
  const issuer = stripSlashes(options.issuer ?? DEFAULT_ISSUER);
  const now = options.now ?? Date.now() / 1000;
  const leeway = options.leeway ?? 60;

  // V1
  const { header, payload, signature, signingInput } = parseToken(token);
  // V2, V3
  if (own(header, "alg") !== "ES256") throw new EmbedVerifyError("unsupported_alg");
  if (own(header, "typ") !== EMBED_TOKEN_TYP) throw new EmbedVerifyError("bad_typ");
  // V4: jku, x5u, jwk, x5c are never read.
  const kid = own(header, "kid");
  if (typeof kid !== "string") throw new EmbedVerifyError("unknown_kid");
  // V5
  if (signature.length !== 64) throw new EmbedVerifyError("bad_signature");
  // V6
  let jwk: EmbedJwk;
  if (options.jwks != null) {
    const found = findKey(options.jwks, kid);
    if (found === null) throw new EmbedVerifyError("unknown_kid");
    jwk = found;
  } else {
    jwk = await (options.cache ?? DEFAULT_CACHE).keyFor(issuer, kid, now);
  }
  // V7
  if (!(await signatureIsValid(jwk, signature, signingInput))) {
    throw new EmbedVerifyError("bad_signature");
  }
  // V8
  if (own(payload, "iss") !== issuer) throw new EmbedVerifyError("bad_issuer");
  // V9
  if (own(payload, "aud") !== stripSlashes(audience)) throw new EmbedVerifyError("bad_audience");
  // V10
  const exp = own(payload, "exp");
  if (!isNumber(exp)) throw new EmbedVerifyError("malformed");
  if (now > exp + leeway) throw new EmbedVerifyError("expired");
  const nbf = own(payload, "nbf");
  if (nbf !== undefined && nbf !== null) {
    if (!isNumber(nbf)) throw new EmbedVerifyError("malformed");
    if (now < nbf - leeway) throw new EmbedVerifyError("not_yet_valid");
  }
  // V11
  const tenant = own(payload, "tenant");
  if (typeof tenant !== "string") throw new EmbedVerifyError("malformed");
  if (!tenants.includes("*") && !tenants.includes(tenant)) {
    throw new EmbedVerifyError("bad_tenant");
  }
  // V12
  const jti = own(payload, "jti");
  if (typeof jti !== "string") throw new EmbedVerifyError("malformed");
  const sub = own(payload, "sub") ?? null;
  const email = own(payload, "email") ?? null;
  if ((sub !== null && typeof sub !== "string") || (email !== null && typeof email !== "string")) {
    throw new EmbedVerifyError("malformed");
  }
  const emailVerified = own(payload, "email_verified") ?? false;
  if (typeof emailVerified !== "boolean") throw new EmbedVerifyError("malformed");
  const data = own(payload, "data") ?? null;
  if (data !== null && !isObject(data)) throw new EmbedVerifyError("malformed");
  const expSeconds = Math.trunc(exp);
  // V13
  if (options.onJti != null && !(await options.onJti(jti, expSeconds))) {
    throw new EmbedVerifyError("replayed");
  }
  return { tenant, sub, email, emailVerified, data, jti, exp: expSeconds };
}

function bodyBytes(body: string | Uint8Array): Bytes {
  if (typeof body === "string") return utf8.encode(body);
  if (body instanceof Uint8Array) return new Uint8Array(body);
  throw new TypeError("body must be a string or a Uint8Array");
}

async function sign(
  secret: string,
  body: Bytes,
  timestamp: number,
  idempotencyKey: string,
): Promise<Record<string, string>> {
  let rawKey = utf8.encode(secret);
  // WebCrypto refuses an empty HMAC key; HMAC pads short keys with zeros up to
  // the 64-byte block, so 64 zero bytes give the same signature.
  if (rawKey.length === 0) rawKey = new Uint8Array(64);
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const prefix = utf8.encode(`${timestamp}.${idempotencyKey}.`);
  const message = new Uint8Array(prefix.length + body.length);
  message.set(prefix, 0);
  message.set(body, prefix.length);
  const digest = new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, message));
  return {
    "X-Bapp-Timestamp": String(timestamp),
    "X-Bapp-Idempotency-Key": idempotencyKey,
    "X-Bapp-Signature": "sha256=" + toHex(digest),
  };
}

/**
 * The headers that sign `body` for a flow webhook:
 * `X-Bapp-Signature` = `sha256=` + hex HMAC-SHA256(secret, `${timestamp}.${key}.` + body).
 *
 * Without `idempotencyKey` a random 32-character hex key is used; send the same
 * key again when retrying the same event. A string body is signed as its UTF-8 bytes.
 */
export async function signFlowWebhook(
  secret: string,
  body: string | Uint8Array,
  opts: { timestamp?: number; idempotencyKey?: string } = {},
): Promise<Record<string, string>> {
  return sign(
    secret,
    bodyBytes(body),
    opts.timestamp ?? Math.floor(Date.now() / 1000),
    opts.idempotencyKey ?? randomKey(),
  );
}

export interface WebhookResult {
  status: number;
  /** The decoded JSON answer, or null. */
  body: unknown;
  idempotencyKey: string;
}

/**
 * POST `body` (sent byte for byte as signed) to a flow webhook URL.
 *
 * Retries transport errors and HTTP 429/500/502/503/504 up to `maxRetries` times
 * (default 3, waiting `backoffMs * 2 ** attempt`, default 500 ms), with a fresh
 * timestamp and the same idempotency key. Any other status, a redirect included,
 * is returned at once: redirects are not followed. No client credentials are
 * sent: the signature is the only authentication.
 */
export async function sendFlowWebhook(
  url: string,
  secret: string,
  body: string | Uint8Array,
  opts: {
    idempotencyKey?: string;
    maxRetries?: number;
    backoffMs?: number;
    fetch?: typeof fetch;
  } = {},
): Promise<WebhookResult> {
  const bytes = bodyBytes(body);
  const idempotencyKey = opts.idempotencyKey ?? randomKey();
  const maxRetries = opts.maxRetries ?? 3;
  const backoffMs = opts.backoffMs ?? 500;
  const doFetch = opts.fetch ?? globalThis.fetch;
  for (let attempt = 0; ; attempt++) {
    const headers = await sign(secret, bytes, Math.floor(Date.now() / 1000), idempotencyKey);
    headers["Content-Type"] = "application/json";
    let response: Response | undefined;
    try {
      response = await doFetch(url, {
        method: "POST",
        headers,
        body: bytes,
        redirect: "manual",
        credentials: "omit",
        signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      });
    } catch (err) {
      if (attempt >= maxRetries) throw err;
    }
    if (response !== undefined) {
      if (!RETRY_STATUSES.has(response.status) || attempt >= maxRetries) {
        let answer: unknown = null;
        try {
          const text = await response.text();
          answer = text === "" ? null : JSON.parse(text);
        } catch {
          answer = null;
        }
        return { status: response.status, body: answer, idempotencyKey };
      }
      try {
        await response.body?.cancel();
      } catch {
        // The answer to a retried attempt is not needed.
      }
    }
    if (backoffMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, backoffMs * 2 ** attempt));
    }
  }
}
