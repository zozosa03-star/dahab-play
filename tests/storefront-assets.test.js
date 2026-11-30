import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("SQL schema contains real line breaks around indexes", async () => {
  const schema = await read("../schema.sql");
  assert.doesNotMatch(schema, /\\\\nCREATE/);
  assert.match(schema, /CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_owner/);
});

test("service worker caches the exact versioned storefront assets", async () => {
  const [html, serviceWorker] = await Promise.all([
    read("../public/index.html"),
    read("../public/service-worker.js")
  ]);
  const css = html.match(/href="(\\/style\\.css\\?v=[^"]+)"/)?.[1];
  const js = html.match(/src="(\\/app\\.js\\?v=[^"]+)"/)?.[1];
  assert.ok(css, "versioned stylesheet reference exists");
  assert.ok(js, "versioned app script reference exists");
  assert.ok(serviceWorker.includes(`"${css}"`), "service worker caches the stylesheet URL");
  assert.ok(serviceWorker.includes(`"${js}"`), "service worker caches the app script URL");
});

test("storefront script has no stray escaped newline before auth setup", async () => {
  const app = await read("../public/app.js");
  assert.doesNotMatch(app, /\\\\nconst authDialog/);
});
