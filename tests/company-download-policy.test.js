import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(new URL("../migrations/0010_facebook_lite_legacy_devices.sql", import.meta.url), "utf8");
const policy = readFileSync(new URL("../docs/official-download-policy.md", import.meta.url), "utf8");
const webApp = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const nativeApp = readFileSync(new URL("../android/app/src/main/java/com/dahabplay/app/NativeStoreActivity.java", import.meta.url), "utf8");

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

test("web catalog supports verified company-hosted direct APK links separately from official pages", () => {
  assert.match(webApp, /app\.source_kind === "official_direct"/);
  assert.match(webApp, /تنزيل مباشر من خوادم الشركة/);
  assert.match(webApp, /فتح المصدر للتثبيت/);
});

test("Android catalog distinguishes direct company downloads from official website links", () => {
  assert.match(nativeApp, /official_direct/);
  assert.match(nativeApp, /تنزيل من خوادم الشركة/);
  assert.match(nativeApp, /فتح الموقع الرسمي/);
});

test("application version comparison uses numeric segments, not lexicographic text", () => {
  const match = webApp.match(/function dahabVersionCompare\(a, b\) \{[\s\S]*?\n\}/);
  assert.ok(match, "version comparison helper must exist");
  const compare = new Function("return (" + match[0] + ");")();
  assert.equal(compare("1.10", "1.9"), 1);
  assert.equal(compare("1.4.0", "1.3.9"), 1);
  assert.equal(compare("2.0", "2.0.1"), -1);
  assert.equal(compare("1.4.0", "1.4.0"), 0);
});

test("the web app script cache URL is synchronized with the service worker", () => {
  const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const serviceWorker = readFileSync(new URL("../public/service-worker.js", import.meta.url), "utf8");
  const htmlScript = html.match(/<script src="(\/app\.js\?v=[^"]+)"/);
  const workerScript = serviceWorker.match(/"\/app\.js\?v=[^"]+"/);
  assert.ok(htmlScript, "index.html must load the app script with a versioned URL");
  assert.ok(workerScript, "service worker must cache the versioned app script");
  assert.equal(workerScript[0].slice(1, -1), htmlScript[1]);
});

test("Android launcher keeps its download history connected to DownloadManager", () => {
  const manifest = readFileSync(new URL("../android/app/src/main/AndroidManifest.xml", import.meta.url), "utf8");
  const launcher = manifest.match(/<activity\\s+android:name="\\.NativeStoreActivity"[\\s\\S]*?<\\/activity>/);
  assert.ok(launcher, "NativeStoreActivity must remain the launcher activity");
  assert.match(launcher[0], /android.intent.action.MAIN/);
  assert.match(launcher[0], /android.intent.category.LAUNCHER/);
  assert.match(nativeApp, /new DownloadManager\\.Request\\(uri\\)/);
  assert.match(nativeApp, /manager\\.enqueue\\(request\\)/);
  assert.match(nativeApp, /rememberDownload\\(downloadId\\)/);
  assert.match(nativeApp, /new DownloadManager\\.Query\\(\\)\\.setFilterById\\(id\\)/);
  assert.match(nativeApp, /manager\\.getUriForDownloadedFile\\(id\\)/);
  assert.match(nativeApp, /manager\\.remove\\(id\\)/);
  assert.match(nativeApp, /forgetDownload\\(id\\)/);
});
