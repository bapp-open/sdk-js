// Tests for @bapp/auto-api-client/browser (helpers for the page inside the iframe).
//
//   node --test test/browser.test.ts
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";

import { readTokenFromLocation, requestClose } from "../lib/browser.ts";

interface FakeWindow {
  location: { href: string };
  history: {
    state: unknown;
    replaceState: (state: unknown, unused: string, url: string) => void;
  };
  parent: unknown;
  replaced: Array<{ state: unknown; unused: string; url: string }>;
  posted: Array<{ message: unknown; targetOrigin: string }>;
}

function fakeWindow(href: string, opts: { topLevel?: boolean } = {}): FakeWindow {
  const win: FakeWindow = {
    location: { href },
    history: {
      state: { kept: true },
      replaceState(state, unused, url) {
        win.replaced.push({ state, unused, url });
        win.location.href = url;
      },
    },
    parent: null,
    replaced: [],
    posted: [],
  };
  win.parent = opts.topLevel
    ? win
    : {
        postMessage(message: unknown, targetOrigin: string) {
          win.posted.push({ message, targetOrigin });
        },
      };
  (globalThis as any).window = win;
  return win;
}

afterEach(() => {
  delete (globalThis as any).window;
});

test("reads the fragment token and removes it", () => {
  const win = fakeWindow("https://editor.exemplu.ro/edit?x=1#session=aaa.bbb.ccc&tab=2");
  assert.equal(readTokenFromLocation(), "aaa.bbb.ccc");
  assert.equal(win.replaced.length, 1);
  assert.equal(win.replaced[0].url, "https://editor.exemplu.ro/edit?x=1#tab=2");
  assert.deepEqual(win.replaced[0].state, { kept: true });
  assert.equal(win.replaced[0].unused, "");
});

test("drops an empty fragment", () => {
  const win = fakeWindow("https://editor.exemplu.ro/edit#session=t");
  assert.equal(readTokenFromLocation(), "t");
  assert.equal(win.replaced.length, 1);
  assert.equal(win.replaced[0].url, "https://editor.exemplu.ro/edit");
});

test("reads the query token", () => {
  const win = fakeWindow("https://editor.exemplu.ro/edit?session=t&x=1");
  assert.equal(readTokenFromLocation(), "t");
  assert.equal(win.replaced.length, 1);
  assert.equal(win.replaced[0].url, "https://editor.exemplu.ro/edit?x=1");
});

test("returns null without a token", () => {
  const win = fakeWindow("https://editor.exemplu.ro/edit?x=1#tab=2");
  assert.equal(readTokenFromLocation(), null);
  assert.equal(win.replaced.length, 0);
});

test("reads a custom parameter name", () => {
  const win = fakeWindow("https://editor.exemplu.ro/edit#t=abc&session=other");
  assert.equal(readTokenFromLocation("t"), "abc");
  assert.equal(win.replaced[0].url, "https://editor.exemplu.ro/edit#session=other");
});

test("requestClose posts bapp:close", () => {
  const win = fakeWindow("https://editor.exemplu.ro/edit");
  requestClose({ refresh: true });
  requestClose();
  requestClose({ targetOrigin: "https://app.exemplu.ro" });
  assert.deepEqual(win.posted, [
    { message: { type: "bapp:close", refresh: true }, targetOrigin: "*" },
    { message: { type: "bapp:close", refresh: false }, targetOrigin: "*" },
    { message: { type: "bapp:close", refresh: false }, targetOrigin: "https://app.exemplu.ro" },
  ]);
});

test("requestClose does nothing outside an iframe", () => {
  const win = fakeWindow("https://editor.exemplu.ro/edit", { topLevel: true });
  (win as any).postMessage = () => {
    throw new Error("must not post to itself");
  };
  requestClose({ refresh: true });
  assert.equal(win.posted.length, 0);
});

test("browser entry exposes no verification", async () => {
  const mod = await import("../lib/browser.ts");
  assert.deepEqual(Object.keys(mod).sort(), ["readTokenFromLocation", "requestClose"]);
});
