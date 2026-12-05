// Runner R1-R4 for @bapp/auto-api-client/server against the shared vectors
// (test/vectors.json is the file every BAPP SDK is tested against).
//
//   node --test test/server.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import {
  ANY_TENANT,
  DEFAULT_ISSUER,
  EmbedVerifyError,
  JwksCache,
  sendFlowWebhook,
  signFlowWebhook,
  verifyEmbedToken,
} from "../lib/server.ts";

const V = JSON.parse(readFileSync(new URL("./vectors.json", import.meta.url), "utf8"));

const HOOK_URL = "https://exemplu.ro/api/flow-hook/t/f/";
const FORBIDDEN_HEADERS = ["authorization", "cookie", "x-tenant-id", "x-app-slug"];
const JWKS_URL = V.issuer + "/.well-known/jwks.json";

function tokenCase(name: string): any {
  const found = V.tokens.find((c: any) => c.name === name);
  if (!found) throw new Error(`no vector ${name}`);
  return found;
}

async function errorCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (err) {
    assert.ok(err instanceof EmbedVerifyError, `expected EmbedVerifyError, got ${err}`);
    return err.code;
  }
  assert.fail("expected the call to fail");
}

function sortedJson(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}

test("token vectors", async (t) => {
  for (const c of V.tokens) {
    await t.test(c.name, async () => {
      const seen: Array<[string, number]> = [];
      let onJti: ((jti: string, exp: number) => boolean) | undefined;
      if (c.on_jti === "accept") onJti = (jti, exp) => (seen.push([jti, exp]), true);
      else if (c.on_jti === "reject") onJti = (jti, exp) => (seen.push([jti, exp]), false);
      const options = {
        audience: c.audience,
        tenants: c.tenants,
        issuer: c.issuer,
        jwks: V.jwks,
        now: c.now,
        onJti,
      };
      if (c.expect.ok) {
        const claims = await verifyEmbedToken(c.token, options);
        const want = c.expect.claims;
        assert.equal(claims.tenant, want.tenant);
        assert.equal(claims.sub, want.sub);
        assert.equal(claims.email, want.email);
        assert.equal(claims.emailVerified, want.email_verified);
        assert.equal(claims.jti, want.jti);
        assert.equal(claims.exp, want.exp);
        assert.equal(sortedJson(claims.data), sortedJson(want.data));
        if (c.on_jti === "accept") assert.deepEqual(seen, [[want.jti, want.exp]]);
      } else {
        assert.equal(await errorCode(verifyEmbedToken(c.token, options)), c.expect.error);
      }
    });
  }
});

test("tenants must be an array", async () => {
  const c = tokenCase("valid_minimal");
  await assert.rejects(
    verifyEmbedToken(c.token, {
      audience: c.audience,
      tenants: "42" as any,
      issuer: c.issuer,
      jwks: V.jwks,
      now: c.now,
    }),
    TypeError,
  );
});

test("any tenant constant", async () => {
  assert.ok(ANY_TENANT.includes("*"));
  assert.ok(Object.isFrozen(ANY_TENANT));
  const c = tokenCase("valid_minimal");
  const claims = await verifyEmbedToken(c.token, {
    audience: c.audience,
    tenants: ANY_TENANT,
    issuer: c.issuer,
    jwks: V.jwks,
    now: c.now,
  });
  assert.equal(claims.tenant, "42");
});

test("default issuer is DEFAULT_ISSUER", async () => {
  const urls: string[] = [];
  const cache = new JwksCache(async (url) => {
    urls.push(url);
    return V.jwks;
  });
  const c = tokenCase("valid_minimal");
  // The token was issued by another address, so it is refused after the key lookup.
  const code = await errorCode(
    verifyEmbedToken(c.token, { audience: c.audience, tenants: c.tenants, cache, now: c.now }),
  );
  assert.equal(code, "bad_issuer");
  assert.deepEqual(urls, [DEFAULT_ISSUER + "/.well-known/jwks.json"]);
});

test("webhook vectors", async () => {
  for (const w of V.webhooks) {
    const expected = {
      "X-Bapp-Timestamp": String(w.timestamp),
      "X-Bapp-Idempotency-Key": w.idempotency_key,
      "X-Bapp-Signature": w.signature,
    };
    const fromBytes = await signFlowWebhook(w.secret, new TextEncoder().encode(w.body), {
      timestamp: w.timestamp,
      idempotencyKey: w.idempotency_key,
    });
    assert.deepEqual(fromBytes, expected, w.name);
    // A string body is signed as its UTF-8 bytes.
    const fromString = await signFlowWebhook(w.secret, w.body, {
      timestamp: w.timestamp,
      idempotencyKey: w.idempotency_key,
    });
    assert.deepEqual(fromString, expected, w.name);
  }
  // WebCrypto refuses an empty HMAC key; the result must still match node:crypto.
  const emptyBody = '{"a":"ș"}';
  const emptySecret = await signFlowWebhook("", emptyBody, {
    timestamp: 1700000000,
    idempotencyKey: "k-1",
  });
  const reference = createHmac("sha256", "")
    .update(`1700000000.k-1.` + emptyBody, "utf8")
    .digest("hex");
  assert.equal(emptySecret["X-Bapp-Signature"], "sha256=" + reference);
  const generated = await signFlowWebhook("s3cr3t", "{}");
  assert.match(generated["X-Bapp-Idempotency-Key"], /^[0-9a-f]{32}$/);
  assert.match(generated["X-Bapp-Timestamp"], /^[0-9]+$/);
});

test("jwks cache", async () => {
  const t0 = V.now;
  const urls: string[] = [];
  const cache = new JwksCache(async (url) => {
    urls.push(url);
    return urls.length === 1 ? V.jwks_a_only : V.jwks;
  });
  assert.equal((await cache.keyFor(V.issuer, V.kid_a, t0)).kid, V.kid_a);
  assert.equal(urls.length, 1);
  assert.equal(await errorCode(cache.keyFor(V.issuer, V.kid_b, t0 + 10)), "unknown_kid");
  assert.equal(urls.length, 1);
  assert.equal((await cache.keyFor(V.issuer, V.kid_b, t0 + 61)).kid, V.kid_b);
  assert.equal(urls.length, 2);
  assert.equal(await errorCode(cache.keyFor(V.issuer, "nope", t0 + 70)), "unknown_kid");
  assert.equal(urls.length, 2);
  assert.equal((await cache.keyFor(V.issuer, V.kid_a, t0 + 360)).kid, V.kid_a);
  assert.equal(urls.length, 2);
  assert.equal((await cache.keyFor(V.issuer, V.kid_a, t0 + 361)).kid, V.kid_a);
  assert.equal(urls.length, 3);
  assert.deepEqual(new Set(urls), new Set([JWKS_URL]));

  const broken = new JwksCache(async () => {
    throw new Error("network down");
  });
  assert.equal(await errorCode(broken.keyFor(V.issuer, V.kid_a, t0)), "jwks_unavailable");
  const noKeys = new JwksCache(async () => ({ no: "keys" }));
  assert.equal(await errorCode(noKeys.keyFor(V.issuer, V.kid_a, t0)), "jwks_unavailable");
});

test("failed fetch keeps the existing entry", async () => {
  const t0 = V.now;
  const answers: unknown[] = [V.jwks, new Error("down")];
  const urls: string[] = [];
  const cache = new JwksCache(async (url) => {
    urls.push(url);
    const answer = answers.length ? answers.shift() : V.jwks;
    if (answer instanceof Error) throw answer;
    return answer;
  });
  await cache.keyFor(V.issuer, V.kid_a, t0);
  assert.equal(await errorCode(cache.keyFor(V.issuer, V.kid_a, t0 + 300)), "jwks_unavailable");
  assert.equal(urls.length, 2);
  // The entry from t0 survived: an unknown kid within 60 s of it does not fetch.
  assert.equal(await errorCode(cache.keyFor(V.issuer, "nope", t0 + 30)), "unknown_kid");
  assert.equal(urls.length, 2);
});

/** A JWKS fetch that answers after a few milliseconds, counting its calls. */
function slowJwks(answers: unknown[]) {
  const urls: string[] = [];
  const fetchJwks = async (url: string) => {
    urls.push(url);
    const answer = answers.length > 1 ? answers.shift() : answers[0];
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (answer instanceof Error) throw answer;
    return answer;
  };
  return { urls, fetchJwks };
}

test("concurrent lookups share one jwks fetch", async () => {
  const t0 = V.now;
  const cold = slowJwks([V.jwks]);
  const coldCache = new JwksCache(cold.fetchJwks);
  const found = await Promise.all(
    Array.from({ length: 20 }, () => coldCache.keyFor(V.issuer, V.kid_a, t0)),
  );
  assert.ok(found.every((jwk) => jwk.kid === V.kid_a));
  assert.equal(cold.urls.length, 1);

  const warm = slowJwks([V.jwks]);
  const cache = new JwksCache(warm.fetchJwks);
  await cache.keyFor(V.issuer, V.kid_a, t0);
  const results = await Promise.allSettled(
    Array.from({ length: 20 }, () => cache.keyFor(V.issuer, "nope", t0 + 61)),
  );
  for (const result of results) {
    assert.equal(result.status, "rejected");
    assert.equal((result.reason as EmbedVerifyError).code, "unknown_kid");
  }
  assert.equal(warm.urls.length, 2);
  assert.equal(await errorCode(cache.keyFor(V.issuer, "nope", t0 + 62)), "unknown_kid");
  assert.equal(warm.urls.length, 2);
});

test("a failed unknown-kid refetch counts against the 60 s window", async () => {
  const t0 = V.now;
  const slow = slowJwks([V.jwks, new Error("down"), V.jwks]);
  const cache = new JwksCache(slow.fetchJwks);
  await cache.keyFor(V.issuer, V.kid_a, t0);
  const results = await Promise.allSettled(
    Array.from({ length: 20 }, () => cache.keyFor(V.issuer, "nope", t0 + 61)),
  );
  for (const result of results) {
    assert.equal((result as PromiseRejectedResult).reason.code, "jwks_unavailable");
  }
  assert.equal(slow.urls.length, 2);
  assert.equal(await errorCode(cache.keyFor(V.issuer, "nope", t0 + 120)), "unknown_kid");
  assert.equal(slow.urls.length, 2);
  // Known keys still come from the entry of t0.
  assert.equal((await cache.keyFor(V.issuer, V.kid_a, t0 + 120)).kid, V.kid_a);
  assert.equal(await errorCode(cache.keyFor(V.issuer, "nope", t0 + 121)), "unknown_kid");
  assert.equal(slow.urls.length, 3);
});

test("keyFor returns a copy of the cached key", async () => {
  const cache = new JwksCache(async () => structuredClone(V.jwks));
  const first = await cache.keyFor(V.issuer, V.kid_a, V.now);
  first.x = "changed";
  const again = await cache.keyFor(V.issuer, V.kid_a, V.now);
  assert.notEqual(again.x, "changed");
});

test("a signature that is not 64 bytes is refused before the key lookup", async () => {
  const urls: string[] = [];
  const cache = new JwksCache(async (url) => {
    urls.push(url);
    return V.jwks;
  });
  const b64url = (value: string | Uint8Array) =>
    Buffer.from(value).toString("base64url");
  const header = b64url(JSON.stringify({ alg: "ES256", typ: "bapp-embed+jwt", kid: "nope" }));
  const payload = b64url(JSON.stringify({ iss: V.issuer }));
  const token = `${header}.${payload}.${b64url(new Uint8Array(70))}`;
  const code = await errorCode(
    verifyEmbedToken(token, { audience: "https://a.ro", tenants: ANY_TENANT, issuer: V.issuer, cache, now: V.now }),
  );
  assert.equal(code, "bad_signature");
  assert.equal(urls.length, 0);
});

test("key headers are ignored", async () => {
  const urls: string[] = [];
  const cache = new JwksCache(async (url) => {
    urls.push(url);
    return V.jwks;
  });
  const good = tokenCase("jku_ignored_valid");
  const claims = await verifyEmbedToken(good.token, {
    audience: good.audience,
    tenants: good.tenants,
    issuer: good.issuer,
    cache,
    now: good.now,
  });
  assert.equal(claims.tenant, good.expect.claims.tenant);
  assert.deepEqual(urls, [JWKS_URL]);

  const evil = tokenCase("jku_header");
  const code = await errorCode(
    verifyEmbedToken(evil.token, {
      audience: evil.audience,
      tenants: evil.tenants,
      issuer: evil.issuer,
      cache,
      now: evil.now,
    }),
  );
  assert.equal(code, "unknown_kid");
  assert.deepEqual(urls, [JWKS_URL]);
});

// -- send ------------------------------------------------------------------

interface Call {
  url: string;
  init: RequestInit;
}

/** A fetch that answers with the given [status, JSON body] in order (the last one repeats). */
function fakeFetch(answers: Array<[number, unknown]>) {
  const calls: Call[] = [];
  const impl = async (url: string | URL | Request, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    const [status, payload] = answers[Math.min(calls.length - 1, answers.length - 1)];
    return new Response(payload == null ? null : JSON.stringify(payload), { status });
  };
  return { calls, fetch: impl as typeof fetch };
}

function headersOf(call: Call): Record<string, string> {
  return Object.fromEntries(new Headers(call.init.headers).entries());
}

async function assertSigned(call: Call, key: string, body: Uint8Array) {
  assert.equal(call.init.method, "POST");
  const headers = headersOf(call);
  for (const name of FORBIDDEN_HEADERS) assert.ok(!(name in headers), `${name} was sent`);
  assert.equal(headers["content-type"], "application/json");
  assert.equal(headers["x-bapp-idempotency-key"], key);
  const sent = call.init.body as Uint8Array;
  assert.ok(sent instanceof Uint8Array);
  assert.deepEqual(Array.from(sent), Array.from(body));
  const expected = await signFlowWebhook("s3cr3t", sent, {
    timestamp: Number(headers["x-bapp-timestamp"]),
    idempotencyKey: key,
  });
  assert.equal(headers["x-bapp-signature"], expected["X-Bapp-Signature"]);
}

test("send retries keep the key without client headers", async () => {
  const fake = fakeFetch([
    [503, null],
    [202, { status: "accepted", run_id: 7 }],
  ]);
  const body = new TextEncoder().encode('{"ref":"abc"}');
  const result = await sendFlowWebhook(HOOK_URL, "s3cr3t", body, { backoffMs: 0, fetch: fake.fetch });
  assert.equal(result.status, 202);
  assert.equal((result.body as any).run_id, 7);
  assert.match(result.idempotencyKey, /^[0-9a-f]{32}$/);
  assert.equal(fake.calls.length, 2);
  for (const call of fake.calls) {
    assert.equal(call.url, HOOK_URL);
    await assertSigned(call, result.idempotencyKey, body);
  }
});

test("send does not retry 401", async () => {
  const fake = fakeFetch([[401, null]]);
  const result = await sendFlowWebhook(HOOK_URL, "s3cr3t", '{"ref":"abc"}', {
    backoffMs: 0,
    idempotencyKey: "k1",
    fetch: fake.fetch,
  });
  assert.equal(result.status, 401);
  assert.equal(result.body, null);
  assert.equal(result.idempotencyKey, "k1");
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].init.redirect, "manual");
  await assertSigned(fake.calls[0], "k1", new TextEncoder().encode('{"ref":"abc"}'));
});

test("send gives up after max retries", async () => {
  const fake = fakeFetch([[503, null]]);
  const result = await sendFlowWebhook(HOOK_URL, "s3cr3t", "{}", {
    maxRetries: 3,
    backoffMs: 0,
    fetch: fake.fetch,
  });
  assert.equal(result.status, 503);
  assert.equal(fake.calls.length, 4);
  const keys = new Set(fake.calls.map((call) => headersOf(call)["x-bapp-idempotency-key"]));
  assert.deepEqual(keys, new Set([result.idempotencyKey]));
});

test("send does not follow redirects (real fetch on loopback)", async () => {
  const requests: Array<{ url?: string; headers: Record<string, unknown> }> = [];
  const target = createServer((req, res) => {
    requests.push({ url: "target", headers: req.headers });
    res.writeHead(202).end();
  });
  await new Promise<void>((resolve) => target.listen(0, "127.0.0.1", resolve));
  const targetUrl = `http://localhost:${(target.address() as AddressInfo).port}/hook/`;
  const first = createServer((req, res) => {
    requests.push({ url: req.url, headers: req.headers });
    req.resume();
    res.writeHead(307, { Location: targetUrl, "Set-Cookie": "lb=sticky; Path=/" }).end();
  });
  await new Promise<void>((resolve) => first.listen(0, "127.0.0.1", resolve));
  try {
    const port = (first.address() as AddressInfo).port;
    const result = await sendFlowWebhook(`http://127.0.0.1:${port}/hook/`, "s3cr3t", "{}", {
      backoffMs: 0,
    });
    assert.equal(result.status, 307);
    assert.equal(result.body, null);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, "/hook/");
    for (const name of FORBIDDEN_HEADERS) assert.ok(!(name in requests[0].headers), `${name} was sent`);
  } finally {
    first.close();
    target.close();
  }
});
