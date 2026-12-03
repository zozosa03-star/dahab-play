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


test("verified catalog imports are scheduled in five-minute batches", async () => {
  const wrangler = await read("../wrangler.toml");
  const worker = await read("../index.js");
  assert.match(wrangler, /crons = \["\*\/5 \* \* \* \*"\]/);
  assert.match(worker, /كل 5 دقائق بحد أقصى 5 تطبيقات/);
});

test("internal APK detail pages are full-screen and do not show external redirect panels", async () => {
  const app = await read("../public/app.js");
  const css = await read("../public/style.css");
  assert.match(app, /const sourceUrl = hasInternalApk \? ""/);
  assert.match(app, /const sourceMarkup = hasInternalApk \? ""/);
  assert.match(app, /data-internal-apk-download/);
  assert.match(app, /activeDetailDownloadController\.abort\(\)/);
  assert.match(css, /#app-detail-dialog\[open\][\s\S]*?height:100dvh/);
});

test("all 2113 source categories map into visible Arabic storefront categories", async () => {
  const worker = await read("../index.js");
  for (const category of ["Customization", "Root & Mods", "Racing Games", "Educational Games", "Game Streaming"]) {
    assert.ok(worker.includes('"'+category+'"'), "missing source category "+category);
  }
  assert.match(worker, /"Customization": "تعديل"/);
  assert.match(worker, /"Root & Mods": "أدوات"/);
});

test("missing 2113 icons are retried in rotating batches without starving later apps", async () => {
  const worker = await read("../index.js");
  assert.match(worker, /\["icon_checked_at", "TEXT"\]/);
  assert.match(worker, /icon_checked_at IS NULL OR icon_checked_at < datetime\('now','-1 day'\)/);
  assert.match(worker, /UPDATE apps SET icon_checked_at=CURRENT_TIMESTAMP WHERE id=\?/);
  assert.match(worker, /function extract2113IconUrl\(pageHtml, packageName\)/);
  assert.match(worker, /h5-cdn\\\.2113\\\.net/);
});

test("broken remote app icons fall back to the app initial in cards and details", async () => {
  const app = await read("../public/app.js");
  assert.match(app, /function attachAppIconFallbacks\(container\)/);
  assert.match(app, /img\.replaceWith\(fallback\)/);
  assert.match(app, /attachAppIconFallbacks\(root\)/);
  assert.match(app, /attachAppIconFallbacks\(fdroidRoot\)/);
  assert.doesNotMatch(app, /onerror="this\.remove\(\)"/);
});


test("automatic imports prioritize useful well-known apps without bypassing source eligibility", async () => {
  const worker = await read("../index.js");
  const priority = [
    "org.telegram.messenger.web",
    "org.videolan.vlc",
    "org.localsend.localsend_app",
    "com.b44t.messenger",
    "com.beemdevelopment.aegis",
    "com.akylas.documentscanner",
    "de.danoeh.antennapod",
    "com.fsck.k9",
    "com.kunzisoft.keepass.libre",
    "com.github.catfriend1.syncthingfork",
    "org.documentfoundation.libreoffice"
  ];
  let previous = -1;
  for (const packageName of priority) {
    const index = worker.indexOf('"' + packageName + '"');
    assert.ok(index > previous, "featured packages should remain in curated priority order");
    previous = index;
  }
  assert.match(worker, /filter\(isEligible2113Entry\)/);
  assert.match(worker, /featuredRank\.get\(a\.package\)/);
});

test("advertising requests support image, video, banner files, and review-only code", async () => {
  const [html, app, worker, admin, schema] = await Promise.all([
    read("../public/index.html"),
    read("../public/app.js"),
    read("../index.js"),
    read("../public/admin.html"),
    read("../schema.sql")
  ]);
  for (const type of ["image", "video", "banner_file", "banner_code"]) {
    assert.ok(html.includes('value="' + type + '"'), "advertiser form exposes " + type);
    assert.ok(worker.includes('"' + type + '"'), "API accepts " + type);
  }
  assert.match(app, /new FormData\(advertiseForm\)/);
  assert.match(worker, /storage\.put\(fileKey,bytes/);
  assert.match(worker, /invalid_file_signature/);
  assert.match(admin, /معاينة الملف المرفوع/);
  assert.match(admin, /عرض كود البنر/);
  assert.match(schema, /ad_type TEXT NOT NULL DEFAULT 'image'/);
});


test("curated Android games are imported before general apps and popular official games are listed", async () => {
  const [worker, app] = await Promise.all([read("../index.js"), read("../public/app.js")]);
  assert.match(worker, /const gameCategories = new Set\(\[/);
  assert.match(worker, /const orderedEntries = \[\.\.\.telegramEntries, \.\.\.gameEntries, \.\.\.otherEntries\]/);
  assert.match(worker, /gameRemaining = Math\.max\(0, 85 - Number\(gameCountRow\?\.total \|\| 0\)\)/);
  for (const game of ["Roblox", "Asphalt Legends", "EA SPORTS FC Mobile", "Brawl Stars", "Subway Surfers", "Candy Crush Saga", "Hill Climb Racing 2", "Among Us", "Mobile Legends: Bang Bang", "Call of Duty: Mobile", "Stumble Guys", "Pokémon GO"]) {
    assert.ok(app.includes('name:' + JSON.stringify(game)), "missing official game listing " + game);
  }
});

test("store home shows advertisements without app cards, wallet shortcuts, or fake featured slots", async () => {
  const [html, app] = await Promise.all([
    read("../public/index.html"),
    read("../public/app.js")
  ]);
  assert.match(html, /id="banner-top"/);
  assert.doesNotMatch(html, /class="download-shortcuts"|class="reserved-apps"/);
  assert.doesNotMatch(app, /loadHomeFeaturedApps|reserved-apps-grid/);
  assert.match(app, /fetch\("\/api\/ads"/);
});

test("Native Android home is ad-only and approved apps are shown in their own categories screen", async () => {
  const store = await read("../android/app/src/main/java/com/dahabplay/app/NativeStoreActivity.java");
  const homeStart = store.indexOf("private void renderHome()");
  const homeEnd = store.indexOf("private HorizontalScrollView buildCategoryChips()", homeStart);
  const home = store.slice(homeStart, homeEnd);
  assert.match(store, /\{"الأقسام","catalog"\}/);
  assert.match(home, /loadAds\(\)/);
  assert.doesNotMatch(home, /addAppCard\(/);
  assert.match(store, /private void renderCatalog\(\)/);
  assert.match(store, /if \(app != null\) addAppCard\(app\)/);
  assert.match(store, /request\("GET", "\/api\/ads"/);
});

test("Android requests exact-alarm access after notification permission and restores saved alarms", async () => {
  const activity = await read("../android/app/src/main/java/com/dahabplay/app/MainActivity.java");
  assert.match(activity, /if \(requestCode == 4101\)[\s\S]*?requestExactAlarmPermissionIfNeeded\(\);/);
  assert.match(activity, /PrayerScheduler\.restore\(this\);/);
});


test("Native Android store and prayer screens share the persisted light and dark theme", async () => {
  const [store, prayer] = await Promise.all([
    read("../android/app/src/main/java/com/dahabplay/app/NativeStoreActivity.java"),
    read("../android/app/src/main/java/com/dahabplay/app/NativePrayerActivity.java")
  ]);
  assert.match(store, /getSharedPreferences\("dahab_native", MODE_PRIVATE\)\.getBoolean\("dark_mode", true\)/);
  assert.match(store, /putBoolean\("dark_mode", dark\)/);
  assert.match(store, /setThemeMode\(true\)/);
  assert.match(store, /setThemeMode\(false\)/);
  assert.match(prayer, /getSharedPreferences\("dahab_native", MODE_PRIVATE\)\.getBoolean\("dark_mode", true\)/);
  assert.match(prayer, /private void applyPalette\(\)/);
  assert.match(prayer, /setStatusBarColor\(BG\)/);
});
