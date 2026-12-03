import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(new URL("../migrations/0010_facebook_lite_legacy_devices.sql", import.meta.url), "utf8");
const policy = readFileSync(new URL("../docs/official-download-policy.md", import.meta.url), "utf8");

test("Facebook Lite is not published until an official Meta-hosted APK link is verified", () => {
  assert.doesNotMatch(migration, /play\.google\.com/i);
  assert.match(migration, /'draft'/);
  assert.match(migration, /'com\.facebook\.lite'/);
  assert.match(migration, /NULL,\s*NULL,\s*NULL,\s*NULL,/);
});

test("company download policy forbids mirroring and requires verified official sources", () => {
  assert.match(policy, /لا نستخدم Google Play/i);
  assert.match(policy, /لا نرفع APK/i);
  assert.match(policy, /HTTPS/i);
  assert.match(policy, /Free Fire/i);
  assert.match(policy, /PUBG MOBILE/i);
  assert.match(policy, /Clash of Clans/i);
});
