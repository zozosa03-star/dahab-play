import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("SQL schema contains real line breaks around indexes", async () => {
  const schema = await read("../schema.sql");
  assert.equal(schema.includes("\\nCREATE"), false);
  assert.match(schema, /CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_owner/);
});

test("service worker caches the exact versioned storefront assets", async () => {
  const [html, serviceWorker] = await Promise.all([
    read("../public/index.html"),
    read("../public/service-worker.js")
  ]);
  const attributes = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  const css = attributes.find((value) => value.startsWith("/style.css?v="));
  const js = attributes.find((value) => value.startsWith("/app.js?v="));
  assert.ok(css, "versioned stylesheet reference exists");
  assert.ok(js, "versioned app script reference exists");
  assert.ok(serviceWorker.includes(`"${css}"`), "service worker caches the stylesheet URL");
  assert.ok(serviceWorker.includes(`"${js}"`), "service worker caches the app script URL");
});

test("storefront script has no stray escaped newline before auth setup", async () => {
  const app = await read("../public/app.js");
  assert.equal(app.includes("\\nconst authDialog"), false);
});
