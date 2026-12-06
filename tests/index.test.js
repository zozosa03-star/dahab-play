import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../index.js";

const request = (path, options = {}) =>
  new Request("https://dahab-play.test" + path, options);



test("owner APK uploads enforce a server-side limit of ten per ten-minute window", async () => {
  const [workerSource, schema, migration, adminHtml] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../schema.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0016_owner_app_upload_limit.sql", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.html", import.meta.url), "utf8")
  ]);
  assert.match(workerSource, /async function reserveOwnerAppUploadSlot\(db, ownerUid\)/);
  assert.match(workerSource, /upload_count < 10/);
  assert.match(workerSource, /datetime\(owner_app_upload_windows\.window_started_at, '\+10 minutes'\)/);
  assert.match(workerSource, /owner_upload_rate_limited/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS owner_app_upload_windows/);
  assert.match(migration, /upload_count INTEGER NOT NULL DEFAULT 0 CHECK\(upload_count BETWEEN 0 AND 10\)/);
  assert.match(adminHtml, /10 تطبيقات خلال كل 10 دقائق/);
  assert.match((await readFile(new URL("../public/admin.js", import.meta.url), "utf8")), /d\.upload_limit\?\.reset_at/);
});


test("confirmed Sham Cash account is shown to advertisers and developers", async () => {
  const [worker, app, home, developer, migration] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/developer.html", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0017_sham_cash_receiving_account.sql", import.meta.url), "utf8")
  ]);
  assert.match(migration, /account_identifier = '9731711f46350e9c572ddde3350cb1b5'/);
  assert.match(worker, /AS sham_cash_account FROM ad_inquiries/);
  assert.match(app, /q\.sham_cash_account/);
  assert.match(home, /id="advertise-sham-cash-account"/);
  assert.match(worker, /SELECT provider,account_identifier,amount_usd,plan_name FROM developer_payment_settings WHERE id=1/);
  assert.match(developer, /payment-info|account_identifier|شام كاش/);
});

test("Sham Cash wallet is shown to advertisers and lifetime developers", async () => {
  const [worker, developer, migration, home] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../public/developer.html", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0010_developer_lifetime_payments.sql", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8")
  ]);
  assert.match(migration, /9731711f46350e9c572ddde3350cb1b5/);
  assert.match(worker, /AS sham_cash_account FROM ad_inquiries/);
  assert.match(home, /advertiseShamCashAccount\.textContent/);
  assert.match(developer, /\/api\/developer\/payment-info/);
  assert.match(developer, /\/api\/developer\/payment-request/);
  assert.match(developer, /developer-payment-wallet/);
  assert.match(developer, /developer-payment-refresh/);
  assert.match(developer, /uploadPanel\.hidden=!lifetimeActivated/);
});

test("owner advertising quotes use the agreed default campaign rates", async () => {
  const admin = await readFile(new URL("../public/admin.js", import.meta.url), "utf8");
  assert.match(admin, /label:"بانر الرئيسية",price:50000/);
  assert.match(admin, /label:"إعلان مميز داخل الأقسام",price:100000/);
  assert.match(admin, /label:"إعلان بارز في السلايدر",price:150000/);
  assert.match(admin, /label:"إعلان فيديو",price:150000/);
  assert.match(admin, /label:"إعلان GIF",price:100000/);
  assert.match(admin, /label:"الشريط النصي",price:50000/);
  assert.match(admin, /label:"البانر السفلي",price:50000/);
});

test("website and Android shell use the same live Dahab Play cloud backend", async () => {
  const [home, appScript, android, worker] = await Promise.all([
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/MainActivity.java", import.meta.url), "utf8"),
    readFile(new URL("../index.js", import.meta.url), "utf8")
  ]);
  assert.match(android, /https:\/\/dahab-play\.zozosa03\.workers\.dev\//);
  assert.match(android, /addJavascriptInterface\(new DahabBridge\(this\), "DahabNative"\)/);
  assert.match(home, /\/app\.js\?v=20261206-ad-rewards-5/);
  assert.match(appScript, /fetch\(["']\/api\/apps/);
  assert.match(appScript, /fetch\(["']\/api\/ads/);
  assert.match(worker, /url\.pathname === "\/api\/apps" && request\.method === "GET"/);
  assert.match(worker, /url\.pathname === "\/api\/ads" && request\.method === "GET"/);
});

test("app details popup, account controls, ads management and prayer alerts have wired UI", async () => {
  const [home, appScript, adminHtml, adminScript, prayer, native, scheduler, receiver] = await Promise.all([
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8"),
    readFile(new URL("../public/prayer.js", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/MainActivity.java", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/PrayerScheduler.java", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/PrayerAlarmReceiver.java", import.meta.url), "utf8")
  ]);
  for (const id of ["app-detail-dialog", "app-detail-title", "app-detail-developer", "app-detail-download", "app-review-form", "prayer-notifications"]) {
    assert.ok(home.includes('id="' + id + '"'), "missing storefront control: " + id);
  }
  assert.match(appScript, /appDetailDialog\.showModal\(\)/);
  assert.match(appScript, /appDetailDialog\?\.close\(\)/);
  assert.match(appScript, /app-review-form/);
  for (const tab of ["apps", "upload", "ads", "my-ads", "users", "developers", "cloud", "security", "messages"]) {
    assert.ok(adminHtml.includes('data-tab="' + tab + '"'), "missing owner tab: " + tab);
    assert.ok(adminHtml.includes('id="view-' + tab + '"'), "missing owner view: " + tab);
  }
  assert.match(adminHtml, /#073d35/i);
  assert.match(home, /style\.css\?v=20261206-ad-rewards-2/);
  for (const id of ["owner-ad-form", "new-owner-ad", "preview-owner-ad", "save-ad-order", "login-form", "users-list"]) assert.ok(adminHtml.includes('id="' + id + '"'), "missing owner UI control: " + id);
  assert.match(adminScript, /data-kind="user-status"/);
  assert.match(adminScript, /data-my-ad-edit/);
  assert.match(adminScript, /data-my-ad-delete/);
  assert.match(adminScript, /\/api\/owner\/cloud-config/);
  assert.match(adminScript, /\/api\/owner\/users/);
  assert.match(prayer, /schedulePrayerAlarms/);
  assert.match(native, /public void schedulePrayerAlarms\(String json\)/);
  assert.match(scheduler, /setExactAndAllowWhileIdle/);
  assert.match(receiver, /حان الآن وقت صلاة/);
});


test("owner can configure a cloud app library and import only checksum-verified APKs", async () => {
  const [worker, adminHtml, adminJs] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8")
  ]);
  for (const route of ["/api/owner/library-source", "/api/owner/library-catalog", "/api/owner/library-import"]) assert.ok(worker.includes(route));
  assert.match(worker, /function safePublicHttpsUrl/);
  assert.match(worker, /apk_hash_mismatch/);
  assert.match(worker, /source_kind,source_label,status\) VALUES \([\s\S]*?'custom_library',\?,\s*'approved'\)/);
  assert.match(adminHtml, /id="owner-library-source-form"/);
  assert.match(adminHtml, /id="library-catalog-list"/);
  assert.match(adminJs, /loadOwnerLibraryCatalog/);
  assert.match(adminJs, /\/api\/owner\/library-import/);
});

test("Facebook Lite is listed with Meta as developer and an official destination", async () => {
  const source = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(source, /name:"Facebook Lite",category:"تواصل",developer:"Meta"/);
  assert.match(source, /source_url:"https:\/\/www\.facebook\.com\/lite\//);
});

test("built-in app directory remains visible when the D1 catalog request fails", async () => {
  const source = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(source, /let data = \{ apps: \[\] \};/);
  assert.match(source, /if \(response\.ok\) data = await response\.json\(\);/);
  assert.match(source, /showing the built-in directory/);
  assert.doesNotMatch(source, /if \(!response\.ok\) throw new Error\("catalog_unavailable"\)/);
});

test("home featured apps fall back to the built-in directory when D1 is unavailable", async () => {
  const source = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  const start = source.indexOf("async function loadHomeFeaturedApps()");
  const end = source.indexOf("const homeFeaturedGrid", start);
  assert.ok(start >= 0 && end > start, "home featured app loader must exist");
  const loader = source.slice(start, end);
  assert.match(loader, /let data = \{ apps: \[\] \};/);
  assert.match(loader, /if \(response\.ok\) data = await response\.json\(\);/);
  assert.match(loader, /using built-in entries/);
  assert.match(loader, /const all = \[\.\.\.verified, \.\.\.officialCompanyApps\];/);
});

test("official app directory includes the additional verified publisher destinations", async () => {
  const source = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  for (const name of ["Brave Browser", "Proton Mail", "Proton VPN", "Bitwarden", "Microsoft 365", "Adobe Acrobat Reader", "Google Meet", "Amazon Shopping", "Shazam", "Notion"]) {
    assert.ok(source.includes('name:"' + name + '"'), "missing catalog entry: " + name);
  }
  for (const url of ["https://brave.com/download/", "https://proton.me/mail", "https://protonvpn.com/download", "https://bitwarden.com/download/", "https://www.microsoft.com/microsoft-365/mobile", "https://www.adobe.com/acrobat/mobile/acrobat-reader.html", "https://meet.google.com/", "https://www.amazon.com/gp/aw", "https://www.shazam.com/apps", "https://www.notion.com/product"]) {
    assert.ok(source.includes(url), "missing official destination: " + url);
  }
});

test("expanded app directory uses unique official Google Play destinations", async () => {
  const source = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  const start = source.indexOf("const officialCompanyApps = [");
  const end = source.indexOf("\n];", start);
  assert.ok(start >= 0 && end > start, "built-in app directory must exist");
  const catalog = source.slice(start, end);
  for (const name of ["Microsoft Outlook", "OneDrive", "LinkedIn", "Pinterest", "Reddit", "Dropbox", "Trello", "Todoist", "Slack", "Netflix", "Twitch", "SoundCloud", "Temple Run 2", "Angry Birds 2", "Plants vs. Zombies 2", "8 Ball Pool", "Gardenscapes", "Homescapes", "Fruit Ninja", "Jetpack Joyride", "Hay Day", "Township", "Royal Match", "Toon Blast", "Minion Rush"]) {
    assert.ok(catalog.includes('name:"' + name + '"'), "missing catalog entry: " + name);
  }
  const storeUrls = catalog.split('source_url:"').slice(1).map(part => part.split('"')[0]).filter(url => url.startsWith("https://play.google.com/store/apps/details?id="));
  assert.ok(storeUrls.length >= 55, "expanded apps and games must link to Google Play listings");
  assert.equal(new Set(storeUrls).size, storeUrls.length, "Google Play destinations must be unique");
  const entries = catalog.split('{name:"').slice(1).map(part => ({name:part.split('"')[0],category:(part.split('",category:"')[1] || "").split('"')[0]}));
  assert.ok(entries.length >= 250, "built-in catalog should include at least 150 apps and 100 games");
  assert.equal(new Set(entries.map(entry => entry.name)).size, entries.length, "catalog names must be unique");
  const packageIdsInCatalog = catalog.match(/package_name:"[A-Za-z0-9._]+"/g) || [];
  assert.ok(packageIdsInCatalog.length >= 250, "every built-in app and game must have a package ID");
  assert.equal(new Set(packageIdsInCatalog).size, packageIdsInCatalog.length, "built-in package IDs must be unique");
  assert.ok(entries.filter(entry => entry.category === "ألعاب").length >= 100, "game directory should include at least 100 games");
  assert.ok(entries.filter(entry => entry.category !== "ألعاب").length >= 150, "useful app directory should include at least 150 apps");
  const packageIds = storeUrls.map(url => new URL(url).searchParams.get("id"));
  assert.equal(new Set(packageIds).size, packageIds.length, "Google Play package IDs must be unique");
});

test("Google Play catalog entries explain the store handoff instead of claiming direct APK install", async () => {
  const source = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(source, /app\.source_kind === "official_store"/);
  assert.match(source, /يفتح صفحة التطبيق في متجر Google Play الرسمي/);
  assert.match(source, /اضغط تثبيت داخل المتجر لإكمال العملية/);
});

test("app detail dialog and prayer controls are present in the web app", async () => {
  const [html, prayerScript] = await Promise.all([
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/prayer.js", import.meta.url), "utf8")
  ]);
  for (const id of ["app-detail-dialog", "app-detail-title", "app-detail-developer", "app-detail-download", "app-review-form"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing app detail element: " + id);
  }
  for (const id of ["prayer-times", "prayer-city", "prayer-country", "prayer-use-location", "prayer-notifications", "prayer-adhan-enabled", "prayer-adhan-preview"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing prayer control: " + id);
  }
  assert.match(prayerScript, /api\.aladhan\.com\/v1\/timings/);
  assert.match(prayerScript, /schedulePrayerAlarms/);
  assert.match(prayerScript, /Notification\.requestPermission/);
});

test("Meta apps never expose external or hosted APK downloads without verified Meta-hosted direct APK", async () => {
  const source = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.ok(source.includes("const isMetaApp = /^(?:meta|whatsapp llc)$/i.test"), "Meta developer detection is present");
  assert.match(source, /const hasInternalApk = !isMetaApp/);
  assert.match(source, /const isDirectApk = !isMetaApp/);
  assert.match(source, /if \(isMetaApp\) externalSource = ""/);
  assert.match(source, /رابط APK مباشر مستضاف رسمياً من Meta/);
});

test("owner login page loads its deferred external script and binds the login form", async () => {
  const [adminHtml, adminScript] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8")
  ]);
  assert.match(adminHtml, /<script src="\/admin\.js(?:\?[^"]*)?" defer><\/script>/);
  assert.doesNotMatch(adminHtml, /<script>\s*[\s\S]*?<\/script>/);
  assert.match(adminScript, /#login-form["']\)\.addEventListener\(["']submit/);
  assert.match(adminScript, /api\(["']\/api\/auth\/login/);
  assert.match(adminScript, /#login-status["']\)\.textContent=["']جارٍ التحقق/);
});

test("owner D1 SQL console is owner-only, single-statement, audited and confirms destructive queries", async () => {
  const workerSource = await readFile(new URL("../index.js", import.meta.url), "utf8");
  const adminHtml = await readFile(new URL("../public/admin.html", import.meta.url), "utf8");
  const adminScript = await readFile(new URL("../public/admin.js", import.meta.url), "utf8");
  assert.match(adminHtml, /data-tab="sql-console"/);
  assert.match(adminHtml, /id="sql-console-query"/);
  assert.match(adminScript, /\/api\/owner\/sql-console/);
  assert.match(workerSource, /single_statement_only/);
  assert.match(workerSource, /confirmation_required/);
  assert.match(workerSource, /owner_sql_console/);
  let ran = 0, logged = 0;
  const DB = { prepare(sql) { return { bind(...values) { return {
    all: async () => ({ results: [{ name: "users", type: "table" }] }),
    run: async () => { ran++; if (/INSERT INTO audit_log/.test(sql)) logged++; return { meta: { changes: 1 } }; }
  }; }, all: async () => ({ results: [] }) }; } };
  const env = { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB };
  const unauthorized = await worker.fetch(request("/api/owner/sql-console", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sql: "SELECT 1" }) }), { DB });
  assert.equal(unauthorized.status, 401);
  const multi = await worker.fetch(request("/api/owner/sql-console", { method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" }, body: JSON.stringify({ sql: "SELECT 1; SELECT 2" }) }), env);
  assert.equal(multi.status, 400);
  const destructive = await worker.fetch(request("/api/owner/sql-console", { method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" }, body: JSON.stringify({ sql: "DELETE FROM users" }) }), env);
  assert.equal(destructive.status, 409);
  assert.equal(ran, 0);
  const read = await worker.fetch(request("/api/owner/sql-console", { method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" }, body: JSON.stringify({ sql: "SELECT 1" }) }), env);
  assert.equal(read.status, 200);
  assert.equal(logged, 1);
});

test("owner panel exposes and syncs cloud-managed home ad module toggles", async () => {
  const [adminHtml, adminScript] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8")
  ]);
  for (const module of ["text", "image_slider", "video", "gif", "bottom_banner"]) {
    assert.match(adminHtml, new RegExp('data-cloud-module="' + module + '"'));
    assert.match(adminScript, new RegExp('"' + module + '"'));
  }
  assert.match(adminScript, /syncCloudHomeModuleInputs\(d\.config\)/);
  assert.match(adminScript, /applyCloudHomeModuleInputs/);
  const worker = await readFile(new URL("../index.js", import.meta.url), "utf8");
  assert.match(worker, /invalid_home_modules/);
});

test("Android storefront applies cloud theme mode and advertising colors", async () => {
  const source = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(source, /cloudDarkThemeState\.value = appearance\.optString\("theme"/);
  assert.match(source, /darkColorScheme\(/);
  assert.match(source, /lightColorScheme\(/);
  assert.match(source, /adBackgroundColorState\.value = parseCloudColor/);
  assert.match(source, /background\(adBackgroundColorState\.value\)/);
  assert.match(source, /color = adTextColorState\.value/);
  assert.match(source, /containerColor = adBackgroundColorState\.value/);
  assert.match(source, /background\(adBackgroundColorState\.value/);
  assert.match(source, /color = adHighlightColorState\.value/);
  assert.match(source, /Card\([\s\S]{0,120}colors = CardDefaults\.cardColors\(containerColor = adBackgroundColorState\.value\)/);
  assert.match(source, /Text\(ad\.description, color = adTextColorState\.value(?:\.copy\(alpha = \.75f\))?/);
});

test("web storefront explicitly applies cloud light and dark themes", async () => {
  const [cloudScript, stylesheet] = await Promise.all([
    readFile(new URL("../public/cloud-config.js", import.meta.url), "utf8"),
    readFile(new URL("../public/style.css", import.meta.url), "utf8")
  ]);
  assert.match(cloudScript, /dataset\.storeTheme = appearance\.theme === "light" \? "light" : "dark"/);
  assert.match(stylesheet, /html\[data-store-theme="light"\]/);
  assert.match(stylesheet, /html\[data-store-theme="dark"\]/);
  const adminScript = await readFile(new URL("../public/admin.js", import.meta.url), "utf8");
  assert.match(adminScript, /p\.style\.background=background/);
  assert.match(adminScript, /heading\.style\.color=primary/);
  assert.match(adminScript, /appSample\.style\.background=surface/);
  assert.match(adminScript, /appSample\.style\.color=text/);
  assert.match(adminScript, /primary:a\.primaryColor\|\|"#073D35"/);
  assert.match(adminScript, /adBackground:ad\.backgroundColor\|\|"#073D35"/);
});

test("owner cloud panel exposes shared category controls and applies them to the config editor", async () => {
  const [adminHtml, adminScript, cloudScript, androidSource] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8"),
    readFile(new URL("../public/cloud-config.js", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8")
  ]);
  assert.match(adminHtml, /id="cloud-category-controls"/);
  assert.match(adminHtml, /data-cloud-category="تواصل"/);
  assert.match(adminScript, /function applyCloudCategoryInputs\(\)/);
  assert.match(adminScript, /config\.navigation\.categories=/);
  assert.match(cloudScript, /configuredCategories/);
  assert.match(androidSource, /optJSONArray\("categories"\)/);
});

test("owner web dashboard exposes per-app download point controls", async () => {
  const [adminHtml, adminScript] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8")
  ]);
  assert.equal((adminHtml.match(/data-tab="app-points"/g) || []).length, 1);
  assert.equal((adminHtml.match(/id="view-app-points"/g) || []).length, 1);
  assert.equal((adminHtml.match(/id="app-point-rewards-list"/g) || []).length, 1);
  assert.equal((adminHtml.match(/id="app-point-rewards-status"/g) || []).length, 1);
  assert.match(adminScript, /async function loadOwnerAppPointRewards\(\)/);
  assert.match(adminScript, /api\("\/api\/owner\/app-point-rewards"\)/);
  assert.match(adminScript, /data-app-point-reward-form/);
  assert.match(adminScript, /enabled:form\.elements\.enabled\.checked/);
});

test("owner cloud panel exposes all five homepage ad module controls", async () => {
  const [adminHtml, adminScript] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8")
  ]);
  assert.equal((adminHtml.match(/id="cloud-home-modules-controls"/g) || []).length, 1);
  for (const module of ["text", "image_slider", "video", "gif", "bottom_banner"]) {
    assert.equal((adminHtml.match(new RegExp('data-cloud-module="' + module + '"', "g")) || []).length, 1);
  }
  assert.equal((adminHtml.match(/id="cloud-home-modules-apply"/g) || []).length, 1);
  assert.match(adminScript, /function syncCloudHomeModuleInputs\(config\)/);
  assert.match(adminScript, /function applyCloudHomeModuleInputs\(\)/);
  assert.match(adminScript, /config\.home\.modules=/);
});

test("health endpoint reports the API is alive", async () => {
  const response = await worker.fetch(request("/api/health"), {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
});

test("owner can save a validated manual ad order", async () => {
  const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
  const updates = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return { run: async () => { updates.push({ sql, values }); return { meta: { changes: 1 } }; } };
        },
        all: async () => ({ results: ids.map(id => ({ id })) })
      };
    },
    batch: async statements => {
      for (const statement of statements) await statement.run();
      return [];
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/manage/reorder", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ ids: [...ids].reverse() })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 200);
  assert.deepEqual(updates.filter(item => /UPDATE ads SET sort_order/.test(item.sql)).map(item => item.values), [[0, ids[1]], [1, ids[0]]]);
  assert.ok(updates.some(item => /owner_ads_reordered/.test(item.values[2])));
});

test("owner ad ordering rejects unauthenticated requests before reading the ad list", async () => {
  let queriedAds = false;
  const DB = {
    prepare(sql) {
      if (/FROM ads/i.test(sql)) queriedAds = true;
      return { bind() { return { first: async () => null }; } };
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/manage/reorder", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ids: [] })
  }), { DB });
  assert.equal(response.status, 401);
  assert.equal(queriedAds, false);
});

test("owner ad ordering rejects duplicate IDs", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const response = await worker.fetch(request("/api/owner/ads/manage/reorder", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ ids: [id, id] })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB: {} });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, "invalid_order");
});

test("owner ad ordering rejects IDs that do not match the current ad list", async () => {
  const knownId = "11111111-1111-4111-8111-111111111111";
  const unknownId = "22222222-2222-4222-8222-222222222222";
  let writes = 0;
  const DB = {
    prepare() {
      return {
        bind() { return { run: async () => { writes++; return { meta: { changes: 1 } }; } }; },
        all: async () => ({ results: [{ id: knownId }] })
      };
    },
    batch: async statements => {
      for (const statement of statements) await statement.run();
      return [];
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/manage/reorder", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ ids: [unknownId] })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 409);
  const body = await response.json();
  assert.equal(body.error, "stale_order");
  assert.equal(writes, 0);
});

test("fresh local database uses the canonical base schema plus visitor analytics only", async () => {
  const [schema, analyticsMigration, pointsMigration, cloudMigration, migration, packageJson] = await Promise.all([
    readFile(new URL("../schema.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0006_visitor_analytics.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0012_owner_app_download_points.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0014_owner_cloud_config.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0015_owner_ad_ordering.sql", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8")
  ]);
  const adsTable = schema.match(/CREATE TABLE IF NOT EXISTS ads \(([\s\S]*?)\n\);/);
  assert.ok(adsTable);
  assert.doesNotMatch(adsTable[1], /sort_order/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS owner_cloud_config/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS app_point_rewards/);
  assert.match(analyticsMigration, /CREATE TABLE IF NOT EXISTS visitor_daily/);
  assert.match(pointsMigration, /CREATE TABLE IF NOT EXISTS app_point_rewards/);
  assert.match(pointsMigration, /CREATE TABLE IF NOT EXISTS app_point_claims/);
  assert.match(cloudMigration, /CREATE TABLE IF NOT EXISTS owner_cloud_config/);
  assert.match(migration, /ALTER TABLE ads ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 1000000/);
  assert.match(JSON.parse(packageJson).scripts["db:local"], /schema\.sql.*0006_visitor_analytics\.sql/);
  assert.match(JSON.parse(packageJson).scripts["db:local"], /0015_owner_ad_ordering/);
  assert.doesNotMatch(JSON.parse(packageJson).scripts["db:local"], /0012_owner_app_download_points|0013_advertising_campaign_workflow|0014_owner_cloud_config/);
});
test("owner panel exposes controls to move and persist ad ordering", async () => {
  const [adminHtml, adminScript] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8")
  ]);
  assert.match(adminHtml, /id="save-ad-order"/);
  assert.match(adminScript, /data-my-ad-move="up"/);
  assert.match(adminScript, /data-my-ad-move="down"/);
  assert.match(adminScript, /\/api\/owner\/ads\/manage\/reorder/);
});

test("public ad feed orders ads using the owner's saved manual order", async () => {
  let query = "";
  const DB = {
    prepare(sql) {
      query = sql;
      return {
        bind() { return { all: async () => ({ results: [] }) }; },
        all: async () => ({ results: [] })
      };
    }
  };
  const response = await worker.fetch(request("/api/ads"), { DB });
  assert.equal(response.status, 200);
  assert.match(query, /ORDER BY sort_order ASC, created_at DESC LIMIT 30/);
});

test("account settings require an authenticated account", async () => {
  const DB = { prepare() { return { bind() { return { first: async () => null }; } }; } };
  const response = await worker.fetch(request("/api/account/settings"), { DB });
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.equal(body.error, "unauthorized");
});

test("assistant keeps working when D1 is not configured", async () => {
  const response = await worker.fetch(request("/api/bot", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "مرحبا" })
  }), {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.match(body.reply, /أهلاً بك في دهب بلاي/);
});

test("assistant falls back when D1 queries fail", async () => {
  const DB = {
    prepare() {
      return { all: async () => { throw new Error("D1 unavailable"); } };
    }
  };
  const response = await worker.fetch(request("/api/bot", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "مرحبا" })
  }), { DB });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.match(body.reply, /أهلاً بك في دهب بلاي/);
});

test("login reports the failing authentication stage when D1 lookup is unavailable", async () => {
  const DB = {
    prepare() {
      return { bind() { return { first: async () => { throw new Error("D1 unavailable"); } }; } };
    }
  };
  const response = await worker.fetch(request("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "owner@example.com", password: "a-valid-test-password" })
  }), { DB });
  assert.equal(response.status, 500);
  const body = await response.json();
  assert.equal(body.error, "auth_database_error");
  assert.equal(body.stage, "account_lookup");
  assert.match(body.message, /لم يتم تغيير الحساب أو كلمة المرور/);
});

test("owner routes reject requests without a verified owner token", async () => {
  const response = await worker.fetch(request("/api/owner/apps", { headers: { authorization: "Bearer owner-token" } }), {});
  assert.equal(response.status, 401);
});

test("reward endpoints require an authenticated account or owner", async () => {
  const points = await worker.fetch(request("/api/points"), {});
  assert.equal(points.status, 401);
  const rewards = await worker.fetch(request("/api/owner/reward-offers"), {});
  assert.equal(rewards.status, 401);
});

test("points endpoint filters reward offer dates with valid SQLite datetime calls", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      statements.push(sql);
      return {
        bind() {
          return {
            first: async () => {
              if (sql.includes("FROM auth_sessions s JOIN users u")) {
                return { uid: "user-1", display_name: "Test", role: "user", status: "active" };
              }
              if (sql.includes("COALESCE(SUM(delta)")) return { balance: 0 };
              return null;
            },
            all: async () => ({ results: [] })
          };
        },
        first: async () => null,
        all: async () => ({ results: [] })
      };
    }
  };
  const response = await worker.fetch(request("/api/points", {
    headers: { cookie: "dahab_session=points-test-session" }
  }), { DB });
  assert.equal(response.status, 200);
  const offersQuery = statements.find(sql => sql.includes("FROM reward_offers o JOIN apps a"));
  assert.ok(offersQuery);
  assert.match(offersQuery, /datetime\(o\.starts_at\)<=CURRENT_TIMESTAMP/);
  assert.match(offersQuery, /datetime\(o\.ends_at\)>CURRENT_TIMESTAMP/);
  assert.doesNotMatch(offersQuery, /o\\.datetime/);
});

test("owner controls per-app download points and audits the change", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => sql.includes("SELECT id FROM apps") ? { id: values[0] } : null,
            run: async () => { statements.push({ sql, values }); return { meta: { changes: 1 } }; },
            all: async () => ({ results: [] })
          };
        }
      };
    }
  };
  const response = await worker.fetch(request("/api/owner/app-point-rewards", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ app_id: "11111111-1111-4111-8111-111111111111", points: 5, enabled: true })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.points, 5);
  assert.equal(body.enabled, true);
  assert.ok(statements.some(item => /INSERT INTO app_point_rewards/.test(item.sql)));
  assert.ok(statements.some(item => /INSERT INTO audit_log/.test(item.sql)));
});

test("per-app reward settings reject zero points", async () => {
  const response = await worker.fetch(request("/api/owner/app-point-rewards", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ app_id: "11111111-1111-4111-8111-111111111111", points: 0, enabled: true })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB: {}
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, "invalid_app_point_reward");
});

test("owner reward levels reject thresholds that are not ascending", async () => {
  const DB = { prepare() { return { bind() { return { first: async () => null }; } }; } };
  const response = await worker.fetch(request("/api/owner/reward-levels", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ bronze_points: 0, silver_points: 100, gold_points: 90, platinum_points: 1000 })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, "invalid_reward_levels");
});

test("developer upload rejects unauthenticated requests", async () => {
  const response = await worker.fetch(request("/api/developer/apps", { method: "POST" }), {});
  assert.equal(response.status, 401);
});

test("developer upload stores a valid APK as pending review", async () => {
  let storedKey = "";
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => ({ uid: "dev-1" }),
            run: async () => ({ success: true, values })
          };
        }
      };
    }
  };
  const APP_FILES = {
    put: async key => { storedKey = key; },
    delete: async () => {}
  };
  const form = new FormData();
  form.set("name", "Test App");
  form.set("description", "A test application");
  form.set("category", "أدوات");
  form.set("version", "1.0");
  form.set("package_name", "com.example.test");
  form.set("apk", new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]), "test.apk");
  const response = await worker.fetch(request("/api/developer/apps", {
    method: "POST",
    headers: { authorization: "Bearer valid-token" },
    body: form
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "dev-1" },
    DB,
    APP_FILES
  });
  assert.equal(response.status, 201);
    assert.match(storedKey, /^apps\/[0-9a-f-]+\.apk$/i);
  const body = await response.json();
  assert.equal(body.app.status, "pending_review");
});

test("download route does not expose unapproved or invalid app ids", async () => {
  const response = await worker.fetch(request("/api/apps/not-an-id/download"), {});
  assert.equal(response.status, 404);
});


test("reward points are recorded only after the complete APK body is consumed and only once", async () => {
  const appId = "11111111-1111-4111-8111-111111111111";
  const offerId = "22222222-2222-4222-8222-222222222222";
  const token = "reward-test-session-token";
  let redemption = null;
  let rewardBatches = 0;
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => {
              if (sql.includes("SELECT id,name,object_key FROM apps")) return { id: appId, name: "Reward App", object_key: "apps/reward.apk" };
              if (sql.includes("FROM auth_sessions s JOIN users u")) return { uid: "user-1", display_name: "Test", role: "user", status: "active" };
              if (sql.includes("FROM reward_offers WHERE id=? AND app_id=?")) return { id: offerId, points: 15, max_redemptions: 0 };
              if (sql.includes("FROM reward_redemptions WHERE offer_id=? AND uid=?")) return redemption;
              return null;
            },
            run: async () => {
              if (sql.includes("INSERT INTO reward_redemptions")) {
                redemption = { id: values[0], status: "pending" };
                return { meta: { changes: 1 } };
              }
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    },
    batch: async () => {
      rewardBatches++;
      if (redemption) redemption.status = "completed";
      return [];
    }
  };
  const APP_FILES = {
    get: async () => ({
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array([0x50, 0x4b, 0x03, 0x04]));
          controller.close();
        }
      })
    })
  };
  const first = await worker.fetch(request("/api/apps/" + appId + "/download?offer_id=" + offerId, {
    headers: { cookie: "dahab_session=" + token }
  }), { DB, APP_FILES });
  assert.equal(first.status, 200);
  assert.equal(rewardBatches, 0);
  await first.arrayBuffer();
  assert.equal(rewardBatches, 1);

  const second = await worker.fetch(request("/api/apps/" + appId + "/download?offer_id=" + offerId, {
    headers: { cookie: "dahab_session=" + token }
  }), { DB, APP_FILES });
  assert.equal(second.status, 409);
  assert.equal(rewardBatches, 1);
});

test("owner-selected app points require a complete download, retry after interruption, and cannot be claimed twice", async () => {
  const appId = "33333333-3333-4333-8333-333333333333";
  const token = "app-point-test-session";
  let claim = null;
  let ledgerInsert = false;
  let batchCount = 0;
  const DB = {
    prepare(sql) {
      return { bind(...values) {
        return {
          first: async () => {
            if (sql.includes("SELECT id,name,object_key FROM apps")) return { id: appId, name: "Point App", object_key: "apps/point.apk" };
            if (sql.includes("FROM auth_sessions s JOIN users u")) return { uid: "user-1", display_name: "Test", role: "user", status: "active" };
            if (sql.includes("SELECT points FROM app_point_rewards")) return { points: 7 };
            if (sql.includes("FROM app_point_claims WHERE app_id=? AND uid=?")) return claim;
            return null;
          },
          run: async () => {
            if (sql.includes("INSERT OR IGNORE INTO app_point_claims")) claim = { id: values[0], status: "pending" };
            return { meta: { changes: 1 } };
          }
        };
      } };
    },
    batch: async statements => {
      batchCount += 1;
      claim.status = "completed";
      ledgerInsert = true;
      return [];
    }
  };
  const APP_FILES = { get: async () => ({ body: new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array([0x50,0x4b,0x03,0x04])); controller.close(); }
  }) }) };
  const download = () => worker.fetch(request("/api/apps/" + appId + "/download", {
    headers: { cookie: "dahab_session=" + token }
  }), { DB, APP_FILES });

  const interrupted = await download();
  assert.equal(interrupted.status, 200);
  assert.equal(ledgerInsert, false, "points must not be credited before the body is consumed");
  await interrupted.body.cancel();
  assert.equal(claim.status, "pending", "an interrupted download must leave the claim retryable");
  assert.equal(batchCount, 0);

  const completed = await download();
  assert.equal(completed.status, 200);
  await completed.arrayBuffer();
  assert.equal(claim.status, "completed");
  assert.equal(ledgerInsert, true);
  assert.equal(batchCount, 1, "the complete retry should credit the reward once");

  const duplicate = await download();
  assert.equal(duplicate.status, 200);
  await duplicate.arrayBuffer();
  assert.equal(batchCount, 1, "a completed app reward must not be credited again");
});

test("owner approval of an advertiser request requires a price, duration and placement quote", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return { bind(...values) {
        return { run: async () => { statements.push({ sql, values }); return { meta: { changes: 1 } }; } };
      } };
    }
  };
  const env = { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB };
  const id = "44444444-4444-4444-8444-444444444444";
  const invalid = await worker.fetch(request("/api/owner/ads/" + id + "/review", {
    method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ status: "approved" })
  }), env);
  assert.equal(invalid.status, 400);

  const approved = await worker.fetch(request("/api/owner/ads/" + id + "/review", {
    method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ status: "approved", amount_minor: 250000, duration_days: 14, placement: "home_slider" })
  }), env);
  assert.equal(approved.status, 200);
  assert.ok(statements.some(item => /quoted_amount_minor/.test(item.sql) && item.values.includes(250000)));
  assert.ok(statements.some(item => /INSERT INTO audit_log/.test(item.sql)));
});

test("owner-created text ads save destination, placement and automatic expiry", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return { bind(...values) {
        return { run: async () => { statements.push({ sql, values }); return { meta: { changes: 1 } }; } };
      } };
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/manage", {
    method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ title: "متجر جديد", content_type: "text", text_content: "اكتشف عروضنا", target_url: "https://example.com", placement: "ticker", duration_days: 5, enabled: true })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB
  });
  assert.equal(response.status, 201);
  const save = statements.find(item => /INSERT INTO ads/.test(item.sql));
  assert.ok(save);
  assert.ok(save.values.includes("text"));
  assert.ok(save.values.includes("ticker"));
  assert.ok(save.values.includes("https://example.com"));
  assert.ok(save.values.some(value => typeof value === "string" && value.includes(" ")), "schedule timestamps use SQLite datetime format");
});

test("owner-created ads can be saved without a destination URL", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return { bind(...values) {
        return {
          first: async () => null,
          run: async () => { statements.push({ sql, values }); return { meta: { changes: 1 } }; }
        };
      } };
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/manage", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ title: "إعلان بلا رابط", content_type: "text", text_content: "شاهد العرض داخل التطبيق", placement: "home_banner", duration_days: 7, enabled: true })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 201);
  const save = statements.find(item => /INSERT INTO ads/.test(item.sql));
  assert.ok(save);
  assert.equal(save.values[11], null, "an omitted destination is stored as SQL NULL");
});

test("re-enabling an expired owner ad starts a fresh campaign window", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return { bind(...values) {
        return {
          first: async () => /SELECT starts_at,ends_at FROM ads/.test(sql)
            ? { starts_at: "2020-01-01 00:00:00", ends_at: "2020-01-03 00:00:00" }
            : null,
          run: async () => { statements.push({ sql, values }); return { meta: { changes: 1 } }; }
        };
      } };
    }
  };
  const id = "77777777-7777-4777-8777-777777777777";
  const response = await worker.fetch(request("/api/owner/ads/manage", {
    method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ id, title: "حملة متجددة", content_type: "text", text_content: "إعلان", target_url: "https://example.com", placement: "home_banner", duration_days: 4, enabled: true })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 201);
  const save = statements.find(item => /INSERT INTO ads/.test(item.sql));
  assert.ok(save);
  assert.notEqual(save.values[5], "2020-01-01 00:00:00");
  assert.match(save.values[5], /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});

test("owner self-managed ads require a finite campaign duration", async () => {
  const DB = {
    prepare() {
      return { bind() { return { run: async () => ({ meta: { changes: 1 } }) }; } };
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/manage", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ title: "حملة بلا مدة", content_type: "text", text_content: "نص الإعلان", target_url: "https://example.com", placement: "home_banner", enabled: true })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, "invalid_duration");
});

test("owner cannot publish an advertiser campaign before payment verification", async () => {
  const DB = {
    prepare(sql) {
      return { bind() {
        return { first: async () => ({ id: "55555555-5555-4555-8555-555555555555", status: "approved", payment_status: "pending_verification", duration_days: 7 }) }; 
      } };
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/55555555-5555-4555-8555-555555555555/publish", {
    method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" }, body: "{}"
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 409);
  const body = await response.json();
  assert.equal(body.error, "approval_and_payment_required");
});

test("owner cannot resume an expired advertiser campaign", async () => {
  const DB = {
    prepare(sql) {
      return { bind() {
        return { first: async () => {
          if (/FROM ad_inquiries/.test(sql)) return { id: "55555555-5555-4555-8555-555555555555", status: "approved", payment_status: "verified", published_ad_id: "66666666-6666-4666-8666-666666666666" };
          if (/SELECT ends_at/.test(sql)) return { expired: 1 };
          return null;
        }, run: async () => ({ meta: { changes: 1 } }) };
      } };
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/55555555-5555-4555-8555-555555555555/status", {
    method: "POST", headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ enabled: true })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, "campaign_expired");
});

test("advertisers can check campaign quote and payment status without exposing contact details", async () => {
  let selectedSql = "";
  const DB = {
    prepare(sql) {
      selectedSql = sql;
      return { bind() {
        return { first: async () => ({ id: "44444444-4444-4444-8444-444444444444", title: "Campaign", status: "approved", quoted_amount_minor: 125000, currency: "SYP", duration_days: 10, placement: "home_banner", payment_status: "awaiting_payment" }) };
      } };
    }
  };
  const response = await worker.fetch(request("/api/advertising/inquiries/44444444-4444-4444-8444-444444444444"), { DB });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.inquiry.quoted_amount_minor, 125000);
  assert.equal(body.inquiry.payment_status, "awaiting_payment");
  assert.equal("contact" in body.inquiry, false);
  assert.doesNotMatch(selectedSql, /contact/i);
});

test("owner can list apps awaiting review", async () => {
  const DB = {
    prepare(sql) {
      return { bind: (...values) => ({ all: async () => ({ results: [{ id: "11111111-1111-4111-8111-111111111111", status: values[0] }] }) }) };
    }
  };
  const response = await worker.fetch(request("/api/owner/apps", {
    headers: { authorization: "Bearer test-owner-token" }
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.apps[0].status, "pending_review");
});

test("owner approval checks Tigris object and records the decision", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => ({ id: values[0], name: "Reviewed App", object_key: "apps/test.apk", status: "pending_review" }),
            run: async () => { statements.push({ sql, values }); return { success: true }; }
          };
        }
      };
    }
  };
  const response = await worker.fetch(request("/api/owner/apps/11111111-1111-4111-8111-111111111111/review", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ status: "approved", note: "Reviewed" })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB,
    APP_FILES: { head: async key => key === "apps/test.apk" ? { size: 10 } : null }
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.app.status, "approved");
  assert.equal(statements.length, 2);
  assert.match(statements[1].sql, /INSERT INTO audit_log/);
});

test("owner cannot approve an app when its APK is missing from Tigris", async () => {
  const DB = {
    prepare() {
      return { bind: (...values) => ({
        first: async () => ({ id: values[0], name: "Missing APK", object_key: "apps/missing.apk", status: "pending_review" }),
        run: async () => ({ success: true })
      }) };
    }
  };
  const response = await worker.fetch(request("/api/owner/apps/11111111-1111-4111-8111-111111111111/review", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ status: "approved" })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB,
    APP_FILES: { head: async () => null }
  });
  assert.equal(response.status, 409);
});


test("registration creates a regular user and issues an HttpOnly session cookie", async () => {
  const calls = [];
  const DB = {
    prepare(sql) {
      return { bind(...values) {
        return {
          run: async () => { calls.push({ sql, values }); return { success: true }; },
          first: async () => ({ uid: values[0], display_name: "Test User", role: "user" })
        };
      } };
    }
  };
  const response = await worker.fetch(request("/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://dahab-play.test" },
    body: JSON.stringify({ display_name: "Test User", email: "test@example.com", password: "a-very-long-test-password", role: "owner", account_type: "developer" })
  }), { DB });
  assert.equal(response.status, 201);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);
  assert.match(response.headers.get("set-cookie"), /SameSite=Lax/);
  const body = await response.json();
  assert.equal(body.user.role, "user");
  const userInsert = calls.find(call => /INSERT INTO users \(uid,display_name,role,status\)/.test(call.sql));
  assert.ok(userInsert, "registration must insert a user row");
  assert.equal(userInsert.values[2], "user", "client-supplied role/account_type must never grant developer access");
  assert.ok(calls.some(call => /INSERT INTO auth_accounts/.test(call.sql)));
  assert.ok(calls.some(call => /INSERT INTO auth_sessions/.test(call.sql)));
});


test("developer application endpoints reject unauthenticated requests", async () => {
  const status = await worker.fetch(request("/api/developer/request-status"), { DB: {} });
  assert.equal(status.status, 401);

  const submit = await worker.fetch(request("/api/developer/request", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://dahab-play.test" },
    body: JSON.stringify({ note: "I want to publish an app" })
  }), { DB: {} });
  assert.equal(submit.status, 401);

  const list = await worker.fetch(request("/api/owner/developer-requests"), { DB: {} });
  assert.equal(list.status, 401);

  const review = await worker.fetch(request("/api/owner/developer-requests/11111111-1111-4111-8111-111111111111/review", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://dahab-play.test" },
    body: JSON.stringify({ status: "approved" })
  }), { DB: {} });
  assert.equal(review.status, 401);
});

test("authentication rejects cross-origin registration", async () => {
  const response = await worker.fetch(request("/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://evil.example" },
    body: JSON.stringify({ display_name: "Test User", email: "test@example.com", password: "a-very-long-test-password" })
  }), { DB: {} });
  assert.equal(response.status, 403);
});


test("developer upload signs requests to the private Tigris bucket", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const request = input instanceof Request ? input : new Request(input, init);
    calls.push({ url: request.url, method: request.method, headers: request.headers });
    return new Response(null, { status: request.method === "PUT" ? 200 : 204 });
  };
  try {
    const DB = {
      prepare(sql) {
        return { bind(...values) {
          return {
            first: async () => ({ uid: "dev-tigris" }),
            run: async () => ({ success: true, values })
          };
        } };
      }
    };
    const form = new FormData();
    form.set("name", "Tigris Test");
    form.set("description", "A Tigris storage test");
    form.set("category", "أدوات");
    form.set("version", "1.0");
    form.set("package_name", "com.example.tigris");
    form.set("apk", new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]), "tigris.apk");
    const response = await worker.fetch(request("/api/developer/apps", {
      method: "POST",
      headers: { authorization: "Bearer valid-token" },
      body: form
    }), {
      AUTH_ADAPTER: { verifyIdToken: async () => "dev-tigris" },
      DB,
      TIGRIS_ACCESS_KEY_ID: "tid_test_access",
      TIGRIS_SECRET_ACCESS_KEY: "tsec_test_secret",
      TIGRIS_BUCKET_NAME: "dahab-play-apks",
      TIGRIS_ENDPOINT: "https://t3.storage.dev"
    });
    assert.equal(response.status, 201);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /^https:\/\/dahab-play-apks\.t3\.storage\.dev\/apps\/[0-9a-f-]+\.apk$/i);
    assert.equal(calls[0].method, "PUT");
    assert.equal(calls[0].headers.get("content-type"), "application/vnd.android.package-archive");
    assert.ok(calls[0].headers.get("authorization")?.startsWith("AWS4-HMAC-SHA256"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("account library requires an authenticated user", async () => {
  const response = await worker.fetch(request("/api/account/library"), { DB: {} });
  assert.equal(response.status, 401);
});

test("account library saves, lists, and removes only approved apps for the signed-in user", async () => {
  const token = "test-library-session";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const tokenHash = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
  const appId = "11111111-1111-4111-8111-111111111111";
  const statements = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => {
              if (sql.includes("FROM auth_sessions")) return { uid: "library-user", role: "user", status: "active" };
              if (sql.includes("FROM apps")) return { id: appId };
              return null;
            },
            all: async () => ({ results: [{ id: appId, name: "Saved App", version: "2.0", saved_at: "2026-12-01 12:00:00" }] }),
            run: async () => { statements.push({ sql, values }); return { success: true }; }
          };
        }
      };
    }
  };
  const headers = { cookie: "dahab_session=" + token, origin: "https://dahab-play.test" };
  const save = await worker.fetch(request("/api/account/library", {
    method: "POST", headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ app_id: appId })
  }), { DB });
  assert.equal(save.status, 201);
  assert.match(statements[0].sql, /INSERT INTO user_library/);
  assert.equal(statements[0].values[0], "library-user");
  assert.equal(statements[0].values[1], appId);

  const list = await worker.fetch(request("/api/account/library", { headers }), { DB });
  assert.equal(list.status, 200);
  const listed = await list.json();
  assert.equal(listed.apps[0].id, appId);
  assert.equal(listed.apps[0].name, "Saved App");

  const remove = await worker.fetch(request("/api/account/library?app_id=" + appId, {
    method: "DELETE", headers
  }), { DB });
  assert.equal(remove.status, 200);
  assert.match(statements[1].sql, /DELETE FROM user_library WHERE uid=\? AND app_id=\?/);
  assert.deepEqual(statements[1].values, ["library-user", appId]);
});


test("owner can delete a published app and its cloud APK", async () => {
  const appId = "123e4567-e89b-12d3-a456-426614174000";
  const statements = [];
  const deletedObjects = [];
  const DB = {
    prepare(sql) {
      return {
        all: async () => /sqlite_master/.test(sql)
          ? { results: ["reward_redemptions", "reward_offers", "app_point_claims", "app_point_rewards", "user_library", "app_updates"].map(name => ({ name })) }
          : { results: [] },
        bind(...values) {
        return {
          sql,
          values,
          first: async () => /SELECT id,object_key,name FROM apps/.test(sql)
            ? { id: appId, object_key: "apps/test.apk", name: "Test App" }
            : null,
          all: async () => /sqlite_master/.test(sql)
            ? { results: ["reward_redemptions", "reward_offers", "app_point_claims", "app_point_rewards", "user_library", "app_updates"].map(name => ({ name })) }
            : /SELECT object_key FROM app_updates/.test(sql)
              ? { results: [{ object_key: "updates/test-v2.apk" }] }
              : { results: [] },
          run: async () => { statements.push({ sql, values }); return { meta: { changes: 1 } }; }
        };
      } };
    },
    batch: async batch => {
      for (const statement of batch) {
        const sql = statement.sql || statement.query || "";
        const values = statement.values || [];
        statements.push({ sql, values });
      }
      return [];
    }
  };
  const response = await worker.fetch(request("/api/owner/apps/" + appId, {
    method: "DELETE",
    headers: { authorization: "Bearer owner-token", origin: "https://dahab-play.test" }
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB,
    APP_FILES: { delete: async key => { deletedObjects.push(key); } }
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.ok, true);
  assert.equal(result.storage_cleanup_pending, false);
  assert.deepEqual(statements.map(item => item.sql.match(/DELETE FROM ([a-z_]+)/)?.[1]), [
    "reward_redemptions", "reward_offers", "app_point_claims",
    "app_point_rewards", "user_library", "app_updates", "apps"
  ]);
  assert.ok(statements.every(item => item.values[0] === appId));
  assert.deepEqual(deletedObjects.sort(), ["apps/test.apk", "updates/test-v2.apk"]);
});

test("owner app deletion reports pending cloud APK cleanup without restoring the app", async () => {
  const appId = "123e4567-e89b-12d3-a456-426614174000";
  const DB = {
    prepare(sql) {
      return {
        all: async () => ({ results: [] }),
        bind(...values) {
        return {
          sql, values,
          first: async () => /SELECT id,object_key,name FROM apps/.test(sql)
            ? { id: appId, object_key: "apps/test.apk", name: "Test App" }
            : null,
          all: async () => ({ results: [] }),
          run: async () => ({ meta: { changes: 1 } })
        };
      } };
    },
    batch: async () => []
  };
  const response = await worker.fetch(request("/api/owner/apps/" + appId, {
    method: "DELETE",
    headers: { authorization: "Bearer owner-token", origin: "https://dahab-play.test" }
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB,
    APP_FILES: { delete: async () => { throw new Error("storage unavailable"); } }
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.ok, true);
  assert.equal(result.storage_cleanup_pending, true);
  assert.match(result.message, /تعذّر تأكيد حذف جميع ملفاته/);
});

test("owner 2113 importer rejects unauthenticated requests", async () => {
  const response = await worker.fetch(request("/api/owner/apps/import-2113", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ package_name: "app.accrescent.client" })
  }), {});
  assert.equal(response.status, 401);
});

test("owner 2113 importer verifies the APK hash before storing and publishing", async () => {
  const originalFetch = globalThis.fetch;
  const apkBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", apkBytes))]
    .map(value => value.toString(16).padStart(2, "0")).join("");
  const app = {
    name: "Accrescent", package: "app.accrescent.client", page: "https://h5.2113.net/apps/accrescent.html",
    category: "System Tools", version: "0.29.1", size: apkBytes.length, sha256,
    signers: ["067a40c4193aad51ac87f9ddfdebb15e24a1850babfa4821c28c5c25c3fdc071"],
    signedBy: "developer", source: "github", license: "Apache-2.0"
  };
  globalThis.fetch = async input => {
    const url = String(input);
    if (url.includes("raw.githubusercontent.com/2113apps/")) {
      return new Response(JSON.stringify({ apps: [app] }), { headers: { "content-type": "application/json" } });
    }
    if (url === app.page) {
      return new Response('<meta name="description" content="Secure app store"><a href="https://h5-dl.2113.net/app.accrescent.client_57-test.apk">Download</a>', {
        headers: { "content-type": "text/html" }
      });
    }
    if (url.startsWith("https://h5-dl.2113.net/")) {
      return new Response(apkBytes, { headers: { "content-length": String(apkBytes.length) } });
    }
    throw new Error("unexpected fetch " + url);
  };
  const statements = [];
  let storedKey = "";
  const DB = {
    prepare(sql) {
      return {
        all: async () => ({ results: ["id", "package_name", "source_url", "source_kind", "source_label", "license"].map(name => ({ name })) }),
        run: async () => { statements.push({ sql, values: [] }); return { success: true }; },
        bind(...values) {
          return {
            first: async () => sql.includes("RETURNING upload_count") ? { upload_count: 1, window_started_at: "2026-12-05 22:00:00", reset_at: "2026-12-05 22:10:00" } : null,
            run: async () => { statements.push({ sql, values }); return { success: true }; }
          };
        }
      };
    }
  };
  const APP_FILES = {
    put: async (key, body, options) => { storedKey = key; assert.equal(body.byteLength, apkBytes.length); assert.equal(options.customMetadata.sha256, sha256); },
    delete: async () => {}
  };
  try {
    const response = await worker.fetch(request("/api/owner/apps/import-2113", {
      method: "POST", headers: { "content-type": "application/json", authorization: "Bearer owner-token" },
      body: JSON.stringify({ package_name: app.package })
    }), {
      AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB, APP_FILES
    });
    assert.equal(response.status, 201);
    assert.match(storedKey, /^apps\/[0-9a-f-]+\.apk$/i);
    assert.ok(statements.some(item => /INSERT INTO apps/.test(item.sql) && item.sql.includes("'2113'")));
    const body = await response.json();
    assert.equal(body.app.package_name, app.package);
    assert.equal(body.app.status, "approved");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("owner 2113 importer refuses a mismatched SHA-256 without storing the APK", async () => {
  const originalFetch = globalThis.fetch;
  const apkBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  const app = {
    name: "Accrescent", package: "app.accrescent.client", page: "https://h5.2113.net/apps/accrescent.html",
    category: "System Tools", version: "0.29.1", size: apkBytes.length, sha256: "0".repeat(64),
    signers: ["067a40c4193aad51ac87f9ddfdebb15e24a1850babfa4821c28c5c25c3fdc071"],
    signedBy: "developer", source: "github", license: "Apache-2.0"
  };
  globalThis.fetch = async input => {
    const url = String(input);
    if (url.includes("raw.githubusercontent.com/2113apps/")) return new Response(JSON.stringify({ apps: [app] }));
    if (url === app.page) return new Response('<a href="https://h5-dl.2113.net/app.apk">Download</a>');
    if (url.startsWith("https://h5-dl.2113.net/")) return new Response(apkBytes);
    throw new Error("unexpected fetch " + url);
  };
  let stored = false;
  const DB = { prepare(sql) { return {
    all: async () => ({ results: ["id", "package_name", "source_url", "source_kind", "source_label", "license"].map(name => ({ name })) }),
    run: async () => ({ success: true }),
    bind() { return { first: async () => null, run: async () => ({ success: true }) }; }
  }; } };
  try {
    const response = await worker.fetch(request("/api/owner/apps/import-2113", {
      method: "POST", headers: { "content-type": "application/json", authorization: "Bearer owner-token" },
      body: JSON.stringify({ package_name: app.package })
    }), {
      AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB,
      APP_FILES: { put: async () => { stored = true; }, delete: async () => {} }
    });
    assert.equal(response.status, 422);
    assert.equal((await response.json()).error, "apk_hash_mismatch");
    assert.equal(stored, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("lifetime developer payments use a separate table from legacy subscriptions", async () => {
  const [workerSource, schema, migration] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../schema.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0010_developer_lifetime_payments.sql", import.meta.url), "utf8")
  ]);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS developer_subscriptions/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS developer_lifetime_subscriptions/);
  assert.match(workerSource, /developer_lifetime_subscriptions/);
  assert.doesNotMatch(workerSource, /(?:FROM|INTO) developer_subscriptions\b/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS developer_payment_settings/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS developer_payment_requests/);
});


test("advertising migration adds every owner-managed ad creative column", async () => {
  const [baseSchema, migration, workerSource] = await Promise.all([
    readFile(new URL("../schema.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0013_advertising_campaign_workflow.sql", import.meta.url), "utf8"),
    readFile(new URL("../index.js", import.meta.url), "utf8")
  ]);
  const adsTable = baseSchema.match(/CREATE TABLE IF NOT EXISTS ads \(([\s\S]*?)\n\);/);
  assert.ok(adsTable, "base ads table exists");
  assert.match(adsTable[1], /\bhtml_code\b/);
  assert.match(adsTable[1], /\bcontent_type\b/);
  assert.match(adsTable[1], /\bplacement\b/);
  assert.match(migration, /ALTER TABLE ads ADD COLUMN content_type TEXT NOT NULL DEFAULT \'html\';/);
  assert.match(workerSource, /INSERT INTO ads \([^)]*html_code/);
  assert.match(workerSource, /SELECT id,title,description,html_code/);
});


test("session cookie parsing safely rejects malformed encoding and origin checks include scheme and port", async () => {
  const workerSource = await readFile(new URL("../index.js", import.meta.url), "utf8");
  const cookieStart = workerSource.indexOf("function cookieValue");
  const cookieEnd = workerSource.indexOf("\nfunction sessionCookie", cookieStart);
  const originStart = workerSource.indexOf("function sameOrigin");
  const originEnd = workerSource.indexOf("\nasync function currentUser", originStart);
  assert.ok(cookieStart >= 0 && cookieEnd > cookieStart);
  assert.ok(originStart >= 0 && originEnd > originStart);
  const cookieFunction = workerSource.slice(cookieStart, cookieEnd);
  const originFunction = workerSource.slice(originStart, originEnd);
  assert.ok(cookieFunction.includes("try { return decodeURIComponent"));
  assert.ok(cookieFunction.includes('catch { return ""'));
  assert.ok(originFunction.includes("new URL(origin).origin === new URL(request.url).origin"));
});


test("fresh schema includes all tables and columns required by migrations 0010-0013", async () => {
  const schema = await readFile(new URL("../schema.sql", import.meta.url), "utf8");
  for (const table of [
    "developer_payment_settings", "developer_payment_requests", "developer_lifetime_subscriptions",
    "app_point_rewards", "app_point_claims"
  ]) assert.match(schema, new RegExp("CREATE TABLE IF NOT EXISTS " + table + "\\b"));
  const inquiryTable = schema.match(/CREATE TABLE IF NOT EXISTS ad_inquiries \(([\s\S]*?)\n\);/);
  const adsTable = schema.match(/CREATE TABLE IF NOT EXISTS ads \(([\s\S]*?)\n\);/);
  assert.ok(inquiryTable, "fresh ad inquiry table exists");
  assert.ok(adsTable, "fresh ads table exists");
  for (const column of ["quoted_amount_minor", "duration_days", "payment_reference", "payment_status", "published_ad_id"]) {
    assert.match(inquiryTable[1], new RegExp("\\b" + column + "\\b"));
  }
  for (const column of ["content_type", "html_code", "placement", "text_content", "asset_key", "advertiser_inquiry_id", "file_type"]) {
    assert.match(adsTable[1], new RegExp("\\b" + column + "\\b"));
  }
});

test("ticker ads preserve each ad destination link", async () => {
  const appSource = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(appSource, /tickerAds\.forEach/);
  assert.match(appSource, /safeAdUrl\(ad\.target_url\)/);
  assert.match(appSource, /noopener noreferrer sponsored/);
});


test("native ticker ads keep individual validated destination links", async () => {
  const composeSource = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(composeSource, /val tickerAds = ads\.filter \{ it\.placement == "ticker" \}/);
  assert.match(composeSource, /safeAdDestination\(ad\.targetUrl\)/);
  assert.match(composeSource, /openAdDestination\(context, ad\.targetUrl\)/);
  assert.match(composeSource, /horizontalScroll\(tickerScrollState\)/);
  assert.match(composeSource, /animateScrollTo\(tickerScrollState\.maxValue\)/);
});


test("owner ad editor exposes the bottom banner placement", async () => {
  const composeSource = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(composeSource, /موضع العرض: home_banner \/ home_slider \/ video \/ gif \/ ticker \/ featured \/ bottom_banner/);
});


test("native home slider renders HTML, video, image and GIF creatives", async () => {
  const composeSource = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(composeSource, /slide\.contentType == "html"/);
  assert.match(composeSource, /slide\.contentType == "video"/);
  assert.match(composeSource, /slide\.contentType == "image" \|\| slide\.contentType == "gif"/);
  assert.match(composeSource, /AdHtmlContent\(slide\.htmlCode, 200\.dp\)/);
});


test("owner-created ads allow an empty destination and validate supplied HTTPS URLs", async () => {
  const [workerSource, composeSource] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8")
  ]);
  assert.match(workerSource, /if \(targetUrl\) \{/);
  assert.match(workerSource, /destination\.protocol !== "https:"/);
  assert.doesNotMatch(workerSource, /if \(!targetUrl\) return json\(\{ error: "target_url_required"/);
  assert.match(composeSource, /رابط الوجهة عند الضغط \(اختياري\)/);
  assert.match(composeSource, /safeAdDestination\(targetUrl\)/);
});


test("native bottom banner renders HTML and video creatives", async () => {
  const composeSource = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(composeSource, /fixedAd\.contentType == "html"/);
  assert.match(composeSource, /fixedAd\.contentType == "video"/);
  assert.match(composeSource, /fixedAd\.contentType == "gif"/);
});


test("native HTML ad creatives respect the slider and bottom banner slot heights", async () => {
  const composeSource = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(composeSource, /AdHtmlContent\(slide\.htmlCode, 200\.dp\)/);
  assert.match(composeSource, /AdHtmlContent\(fixedAd\.htmlCode, 60\.dp\)/);
  assert.match(composeSource, /private fun AdHtmlContent\(html: String, height: androidx\.compose\.ui\.unit\.Dp = 640\.dp\)/);
});


test("advertising migration reuses the legacy HTML column and preserves old creatives", async () => {
  const [legacyMigration, migration] = await Promise.all([
    readFile(new URL("../migrations/0005_owner_managed_ads.sql", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0013_advertising_campaign_workflow.sql", import.meta.url), "utf8")
  ]);
  assert.match(legacyMigration, /ALTER TABLE ads ADD COLUMN html_code TEXT;/);
  assert.doesNotMatch(migration, /ALTER TABLE ads ADD COLUMN html_code TEXT;/);
  const backfill = migration.indexOf("UPDATE ads\nSET content_type = CASE");
  assert.ok(backfill >= 0, "legacy creative backfill exists");
  assert.match(migration.slice(backfill), /WHEN image_url IS NOT NULL AND TRIM\(image_url\) <> '' THEN 'image'/);
  assert.match(migration.slice(backfill), /ELSE 'text'/);
});


test("developer upload authorization accepts active native cookie sessions", async () => {
  const workerSource = await readFile(new URL("../index.js", import.meta.url), "utf8");
  const authStart = workerSource.indexOf("async function requireDeveloper");
  const authEnd = workerSource.indexOf("\nasync function uploadDeveloperApp", authStart);
  assert.ok(authStart >= 0 && authEnd > authStart);
  const authFunction = workerSource.slice(authStart, authEnd);
  assert.match(authFunction, /const sessionUser = await currentUser\(request, env\)/);
  assert.match(authFunction, /sessionUser\?\.role === "developer"/);
  assert.match(authFunction, /Authorization|authorization|Bearer/);
  assert.match(workerSource, /u\.status='active'/);
});


test("native downloads forward the signed-in session for download rewards", async () => {
  const composeSource = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  const downloadStart = composeSource.indexOf("private fun enqueueVerifiedDownload");
  const downloadEnd = composeSource.indexOf("\n    private suspend fun fetchAds", downloadStart);
  assert.ok(downloadStart >= 0 && downloadEnd > downloadStart);
  const downloadFunction = composeSource.slice(downloadStart, downloadEnd);
  assert.match(downloadFunction, /sessionCookie\.isNotBlank\(\)/);
  assert.match(downloadFunction, /request\.addRequestHeader\("Cookie", sessionCookie\)/);
});

test("owner can verify an advertiser payment reference only after it is submitted", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return { bind(...values) {
        return { run: async () => {
          statements.push({ sql, values });
          return { meta: { changes: 1 } };
        } };
      } };
    }
  };
  const id = "88888888-8888-4888-8888-888888888888";
  const response = await worker.fetch(request("/api/owner/ads/" + id + "/payment", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ status: "verified", note: "تمت مطابقة العملية" })
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 200);
  const update = statements.find(item => /UPDATE ad_inquiries SET payment_status/.test(item.sql));
  assert.ok(update);
  assert.equal(update.values[0], "verified");
  assert.equal(update.values[2], id);
  assert.match(update.sql, /payment_status='pending_verification'/);
  assert.ok(statements.some(item => /INSERT INTO audit_log/.test(item.sql)));
});

test("verified advertiser campaign publishes with an explicit finite schedule", async () => {
  const statements = [];
  const inquiryId = "99999999-9999-4999-8999-999999999999";
  const DB = {
    prepare(sql) {
      return { sql, bind(...values) {
        return {
          sql,
          first: async () => ({
            id: inquiryId, title: "حملة اختبار", description: "وصف إعلان اختباري",
            target_url: "https://example.com", status: "approved", payment_status: "verified",
            duration_days: 7, placement: "home_banner", ad_type: "banner_code",
            html_code: "<div>creative</div>", file_key: null, file_type: null
          }),
          run: async () => ({ meta: { changes: 1 } })
        };
      } };
    },
    batch: async items => {
      statements.push(...items.map(item => item.sql));
      return [];
    }
  };
  const response = await worker.fetch(request("/api/owner/ads/" + inquiryId + "/publish", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: "{}"
  }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.ok(body.id);
  assert.match(body.message, /تم نشر الإعلان حتى/);
  assert.ok(statements.some(sql => /INSERT INTO ads/.test(sql) && /ends_at/.test(sql)));
  assert.ok(statements.some(sql => /UPDATE ad_inquiries SET published_ad_id/.test(sql)));
  assert.ok(statements.some(sql => /INSERT INTO audit_log/.test(sql)));
});


test("owner advertising colors target rendered web ad placements", async () => {
  const [stylesheet, cloudScript, renderer] = await Promise.all([
    readFile(new URL("../public/style.css", import.meta.url), "utf8"),
    readFile(new URL("../public/cloud-config.js", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8")
  ]);
  assert.match(cloudScript, /--dahab-ad-text/);
  assert.match(cloudScript, /--dahab-ad-background/);
  assert.match(cloudScript, /--dahab-ad-highlight/);
  assert.match(renderer, /className = "live-ad-card"/);
  assert.match(stylesheet, /\.live-ad-card[\s\S]*?var\(--dahab-ad-background/);
  assert.match(stylesheet, /\.live-ad-ticker[\s\S]*?var\(--dahab-ad-background/);
  assert.match(stylesheet, /\.live-ad-card strong[\s\S]*?var\(--dahab-ad-highlight/);
  assert.match(stylesheet, /\.live-ad-bottom\{[\s\S]*?var\(--dahab-ad-background/);
  assert.match(stylesheet, /\.live-ad-featured>a,[\s\S]*?var\(--dahab-ad-background/);
});


test("app point reward management rejects unauthenticated reads and writes", async () => {
  let databaseTouched = false;
  const env = {
    DB: { prepare() { databaseTouched = true; throw new Error("database must not be queried"); } }
  };
  const getResponse = await worker.fetch(request("/api/owner/app-point-rewards"), env);
  assert.equal(getResponse.status, 401);
  assert.equal((await getResponse.json()).error, "unauthorized");

  const postResponse = await worker.fetch(request("/api/owner/app-point-rewards", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ app_id: "11111111-1111-4111-8111-111111111111", points: 10, enabled: true })
  }), env);
  assert.equal(postResponse.status, 401);
  assert.equal((await postResponse.json()).error, "unauthorized");
  assert.equal(databaseTouched, false, "unauthenticated requests must be rejected before database access");
});

test("app point reward settings reject ambiguous enabled values without writes", async () => {
  let writes = 0;
  const env = {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB: {
      prepare(sql) {
        return {
          bind() {
            return {
              first: async () => ({ id: "33333333-3333-4333-8333-333333333333" }),
              run: async () => { writes += 1; return { meta: { changes: 1 } }; }
            };
          }
        };
      }
    }
  };
  const response = await worker.fetch(request("/api/owner/app-point-rewards", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ app_id: "33333333-3333-4333-8333-333333333333", points: 7, enabled: "true" })
  }), env);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_app_point_reward_enabled");
  assert.equal(writes, 0, "ambiguous enabled values must not modify reward settings");
});

test("Android account points screen displays reward history labels", async () => {
  const source = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(source, /"app_download_reward" to "مكافأة تنزيل تطبيق مكتمل"/);
  assert.match(source, /"reward_offer" to "مكافأة استبدال عرض"/);
  assert.match(source, /سجل آخر الحركات/);
  assert.match(source, /api\/points/);
});

test("user points screen reflects owner-configured app rewards and ledger reasons", async () => {
  const [html, script] = await Promise.all([
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8")
  ]);
  assert.match(html, /id="points-level"/);
  assert.match(html, /تختلف مكافأة التنزيل حسب عدد النقاط الذي يحدده المالك لكل تطبيق/);
  assert.doesNotMatch(html, /تُضاف نقطتان بعد اكتمال تنزيل/);
  assert.match(script, /app_download_reward:\s*"مكافأة تنزيل تطبيق مكتمل"/);
  assert.match(script, /reward_offer:\s*"مكافأة استبدال عرض"/);
  assert.match(script, /data\.level/);
  assert.match(script, /data\.next_level_points/);
});

test("native logout clears the local session even when server logout fails", async () => {
  const source = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  const start = source.indexOf("private suspend fun logout(): String?");
  const end = source.indexOf("private suspend fun fetchDeveloperApps", start);
  assert.ok(start >= 0 && end > start);
  const logout = source.slice(start, end);
  assert.match(logout, /catch \(e: Exception\)/);
  assert.match(logout, /sessionCookie = ""/);
  assert.match(logout, /edit\(\)\.remove\("session"\)\.apply\(\)/);
  assert.match(logout, /authUser = null/);
  assert.ok(logout.indexOf('sessionCookie = ""') > logout.indexOf("catch (e: Exception)"));
});

test("native account points screen displays transaction history and app download rewards", async () => {
  const source = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(source, /val history = data\.optJSONArray\("history"\)/);
  assert.match(source, /val balance = data\.optLong\("balance", 0L\)/);
  assert.match(source, /val nextLevel = data\.optString\("next_level"\)/);
  assert.match(source, /المتبقي للوصول إلى/);
  assert.match(source, /val delta = item\.optLong\("delta", 0L\)/);
  assert.match(source, /app_download_reward" to "مكافأة تنزيل تطبيق مكتمل"/);
  assert.match(source, /سجل آخر الحركات/);
  assert.match(source, /entries\.joinToString\("\\n"\)/);
});

test("web owner dashboard exposes per-app download reward controls", async () => {
  const [html, script] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8")
  ]);
  assert.match(html, /data-tab="app-points"/);
  assert.match(html, /id="view-app-points"/);
  assert.match(html, /id="refresh-app-point-rewards"/);
  assert.match(script, /async function loadOwnerAppPointRewards\(\)/);
  assert.match(script, /\/api\/owner\/app-point-rewards/);
  assert.match(script, /data-app-point-reward-form/);
  assert.match(script, /enabled:form\.elements\.enabled\.checked/);
});

test("owner panel exposes developer review queues and sidebar actions", async () => {
  const [adminHtml, adminScript, worker] = await Promise.all([
    readFile(new URL("../public/admin.html", import.meta.url), "utf8"),
    readFile(new URL("../public/admin.js", import.meta.url), "utf8"),
    readFile(new URL("../index.js", import.meta.url), "utf8")
  ]);
  assert.match(adminHtml, /class="admin-layout"/);
  assert.match(adminHtml, /data-tab="developers"/);
  assert.match(adminHtml, /id="view-developers"/);
  assert.match(adminHtml, /id="developer-requests-list"/);
  assert.match(adminHtml, /id="developer-payments-list"/);
  assert.match(adminScript, /async function loadDevelopers\(/);
  assert.match(adminScript, /developer-request-review/);
  assert.match(adminScript, /developer-payment-review/);
  assert.match(worker, /\/api\/owner\/developer-requests/);
  assert.match(worker, /\/api\/owner\/developer-payments/);
});

test("legal pages distinguish Raaddeeb developer attribution from store owner rights", async () => {
  const [home, terms, privacy, rights, licenses, permissions, manifest] = await Promise.all([
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/terms.html", import.meta.url), "utf8"),
    readFile(new URL("../public/privacy.html", import.meta.url), "utf8"),
    readFile(new URL("../public/rights.html", import.meta.url), "utf8"),
    readFile(new URL("../public/licenses.html", import.meta.url), "utf8"),
    readFile(new URL("../public/permissions.html", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/AndroidManifest.xml", import.meta.url), "utf8")
  ]);
  assert.match(home, /حقوق تطوير المتجر والبوت محفوظة لـ <strong>Raaddeeb ©<\/strong>/);
  assert.match(home, /permissions\.html/);
  assert.match(terms, /15 دولاراً أمريكياً مدى الحياة/);
  assert.match(terms, /حقوق المحتوى وبلاغات الملكية/);
  assert.match(privacy, /أذونات تطبيق Android/);
  assert.match(rights, /حقوق تطوير المتجر والبوت محفوظة لـ Raaddeeb ©/);
  assert.match(rights, /حساب المالك OWNER/);
  assert.match(licenses, /Raaddeeb ©/);
  assert.match(permissions, /الموقع التقريبي والدقيق/);
  assert.match(permissions, /جدولة المنبهات الدقيقة/);
  assert.match(permissions, /طلب تثبيت الحزم/);
  assert.match(manifest, /android\.permission\.POST_NOTIFICATIONS/);
  assert.match(manifest, /android\.permission\.SCHEDULE_EXACT_ALARM/);
  assert.match(manifest, /android\.permission\.REQUEST_INSTALL_PACKAGES/);
});


test("F-Droid search is served through a validated same-origin catalog proxy", async () => {
  const [workerSource, appSource] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8")
  ]);
  assert.match(workerSource, /url\.pathname === "\/api\/fdroid\/search"/);
  assert.match(workerSource, /https:\/\/search\.f-droid\.org\/api\/search_apps\?q=/);
  assert.match(workerSource, /package_name: packageName/);
  assert.match(workerSource, /page\.hostname\)\) return \[\]/);
  assert.match(workerSource, /source_kind: "fdroid"/);
  assert.match(appSource, /fetch\("\/api\/fdroid\/search\?q="/);
  assert.match(appSource, /Array\.isArray\(fdroidData\.apps\)/);
});


test("Google Play catalog cards resolve original store icons through a package-validated proxy", async () => {
  const [worker, app] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8")
  ]);
  const start = app.indexOf("const officialCompanyApps = [");
  const end = app.indexOf("\n];", start);
  assert.ok(start >= 0 && end > start);
  const catalog = app.slice(start, end);
  const iconRoutes = catalog.match(/icon_url:"\/api\/playstore\/icon\?id=[A-Za-z0-9._]+"/g) || [];
  assert.ok(iconRoutes.length >= 245, "Google Play entries should use original store icon URLs");
  assert.ok(app.includes('^\\/api\\/playstore\\/icon\\?id='), "catalog icon URLs must be package-validated by the app renderer");
  assert.match(app, /app\.icon_url && \(\/\^https:/);
  assert.match(app, /else if \(app\.icon_url && \(\/\^https:/);
  assert.match(worker, /url\.pathname === "\/api\/playstore\/icon"/);
  assert.match(worker, /play\.google\.com\/store\/apps\/details\?id=/);
  assert.match(worker, /property=\["']og:image/);
  assert.match(worker, /imageUrl\.hostname !== "play-lh\.googleusercontent\.com"/);
  assert.match(worker, /cacheTtl: 21600/);
});


test("native Android APK installation verifies the downloaded package before prompting install", async () => {
  const nativeStore = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(nativeStore, /copyAndVerifyDownloadedApk/);
  assert.match(nativeStore, /getPackageArchiveInfo\(target\.absolutePath, archiveFlags\)/);
  assert.match(nativeStore, /archive\?\.packageName != expectedPackageName/);
  assert.match(nativeStore, /Intent\.ACTION_INSTALL_PACKAGE/);
  assert.match(nativeStore, /FileProvider\.getUriForFile/);
});


test("native Android store bundles all 150 apps and 100 games with the approved source exceptions", async () => {
  const [assetText, nativeStore] = await Promise.all([
    readFile(new URL("../android/app/src/main/assets/official-app-catalog.json", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8")
  ]);
  const catalog = JSON.parse(assetText);
  assert.ok(catalog.length >= 250);
  assert.ok(catalog.filter(app => app.category === "ألعاب").length >= 100);
  assert.ok(catalog.filter(app => app.category !== "ألعاب").length >= 150);
  assert.equal(new Set(catalog.map(app => app.package_name)).size, catalog.length);
  assert.match(nativeStore, /official-app-catalog\.json/);
  assert.match(nativeStore, /officialDirectDownloadPackages/);
  assert.match(nativeStore, /app\.packageName in officialDirectDownloadPackages/);
  assert.match(nativeStore, /onOpenOfficialSource\(app\.sourceUrl\)/);
});


test("web storefront loads the same complete 150-app and 100-game official catalog as Android", async () => {
  const [webCatalogText, androidCatalogText, appJs] = await Promise.all([
    readFile(new URL("../public/official-app-catalog.json", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/assets/official-app-catalog.json", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8")
  ]);
  const webCatalog = JSON.parse(webCatalogText);
  const androidCatalog = JSON.parse(androidCatalogText);
  assert.deepEqual(webCatalog, androidCatalog);
  assert.equal(webCatalog.length, 250);
  assert.equal(webCatalog.filter(app => app.category === "ألعاب").length, 100);
  assert.equal(webCatalog.filter(app => app.category !== "ألعاب").length, 150);
  assert.equal(new Set(webCatalog.map(app => app.name)).size, 250);
  assert.equal(new Set(webCatalog.map(app => app.package_name)).size, 250);
  assert.match(appJs, /loadExtendedOfficialCatalog/);
  assert.match(appJs, /official-app-catalog\.json/);
  assert.match(appJs, /const builtInCatalog = \[\.\.\.officialCompanyApps/);
});


test("storefront exposes a complete Arabic FAQ page from navigation and footer", async () => {
  const [indexHtml, faqHtml] = await Promise.all([
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/faq.html", import.meta.url), "utf8")
  ]);
  assert.match(indexHtml, /href="\/faq\.html">الأسئلة الشائعة/);
  assert.match(faqHtml, /<html lang="ar" dir="rtl">/);
  assert.match(faqHtml, /كيف أفعّل تنبيهات الصلاة والأذان/);
  assert.match(faqHtml, /كيف أرفع تطبيقي كمطوّر/);
  assert.match(faqHtml, /href="\/terms\.html"/);
  assert.match(faqHtml, /href="\/privacy\.html"/);
  assert.match(faqHtml, /href="\/permissions\.html"/);
});


test("service worker refreshes cache for the expanded catalog and FAQ page", async () => {
  const worker = await readFile(new URL("../public/service-worker.js", import.meta.url), "utf8");
  assert.match(worker, /dahab-play-shell-v90/);
  assert.match(worker, /"\/faq\.html"/);
  assert.match(worker, /"\/official-app-catalog\.json"/);
  assert.match(worker, /app\.js\?v=20261206-ad-rewards-5/);
});


test("native Compose store handles Android system back for drawer, app details, and sections", async () => {
  const source = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(source, /import androidx\.activity\.compose\.BackHandler/);
  assert.match(source, /BackHandler\(enabled = openedApp != null \|\| selected != "رئيسية" \|\| drawerState\.isOpen\)/);
  assert.match(source, /drawerState\.isOpen -> scope\.launch \{ drawerState\.close\(\) \}/);
  assert.match(source, /openedApp != null -> openedApp = null/);
  assert.match(source, /selected != "رئيسية" -> \{\s*selected = "رئيسية"/);
});

test("Compose settings open the native prayer and adhan controls", async () => {
  const source = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8");
  assert.match(source, /onOpenPrayer = \{ startActivity\(Intent\(this, NativePrayerActivity::class\.java\)\) \}/);
  assert.match(source, /onOpenPrayer: \(\) -> Unit/);
  assert.match(source, /OutlinedButton\(onClick = onOpenPrayer[\s\S]{0,180}مواقيت الصلاة والأذان والتنبيهات/);
});

test("ad view rewards require a server-timed ten-second session and foreground-only Android countdown", async () => {
  const [worker, migration, android, web] = await Promise.all([
    readFile(new URL("../index.js", import.meta.url), "utf8"),
    readFile(new URL("../migrations/0016_ad_view_rewards.sql", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/java/com/dahabplay/app/ComposeStoreActivity.kt", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8")
  ]);
  assert.match(worker, /url\.pathname === "\/api\/ads\/reward\/start"/);
  assert.match(worker, /url\.pathname === "\/api\/ads\/reward\/complete"/);
  assert.match(worker, /ON CONFLICT\(uid,ad_id,view_day\) DO UPDATE SET started_at=CURRENT_TIMESTAMP WHERE ad_view_sessions\.completed_at IS NULL/);
  assert.match(worker, /datetime\(started_at\)<=datetime\('now','-10 seconds'\)/);
  assert.match(worker, /INSERT OR IGNORE INTO points_ledger[\s\S]*?'ad_view_reward'/);
  assert.match(migration, /UNIQUE\(uid, ad_id, view_day\)/);
  assert.match(migration, /points_awarded INTEGER NOT NULL DEFAULT 0 CHECK\(points_awarded IN \(0,2\)\)/);
  assert.match(migration, /idx_points_ledger_ad_view_reference/);
  assert.match(android, /Lifecycle\.Event\.ON_STOP/);
  assert.match(android, /SystemClock\.elapsedRealtime\(\)/);
  assert.match(android, /if \(isAppForeground\) \{[\s\S]*?remainingMillis = \(remainingMillis - elapsed\)/);
  assert.match(web, /ad_view_reward/);
  const cardReward = web.slice(web.indexOf('wrapper.className = "live-ad-reward-wrap"'), web.indexOf("const completedResponse", web.indexOf('wrapper.className = "live-ad-reward-wrap"')));
  assert.ok(cardReward.includes("await waitForVisibleSeconds(10,"));
  assert.ok(!cardReward.includes("window.setTimeout(resolve, 1000)"));
});

test("ad reward endpoints enforce origin, database availability, and signed-in sessions at runtime", async () => {
  const paths = ["/api/ads/reward/start", "/api/ads/reward/complete"];
  for (const path of paths) {
    const badOrigin = await worker.fetch(request(path, {
      method: "POST",
      headers: { origin: "https://attacker.example", "content-type": "application/json" },
      body: JSON.stringify({ ad_id: "00000000-0000-4000-8000-000000000001", session_id: "00000000-0000-4000-8000-000000000002" })
    }), { DB: {} });
    assert.equal(badOrigin.status, 403, path + " must reject a foreign origin");
    assert.equal((await badOrigin.json()).error, "bad_origin");

    const unavailable = await worker.fetch(request(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({})
    }), {});
    assert.equal(unavailable.status, 503, path + " must fail closed without D1");
    assert.equal((await unavailable.json()).error, "database_unavailable");

    const unauthenticated = await worker.fetch(request(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({})
    }), { DB: {} });
    assert.equal(unauthenticated.status, 401, path + " must require a signed-in user");
    assert.equal((await unauthenticated.json()).error, "unauthorized");
  }
});

test("home banner does not replace an ad while its reward timer is running", async () => {
  const [app, home] = await Promise.all([
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/index.html", import.meta.url), "utf8")
  ]);
  assert.match(home, /\/app\.js\?v=20261206-ad-rewards-5/);
  const banner = app.slice(app.indexOf("function initCloudBannerAd"), app.indexOf("// Tap the banner video"));
  assert.match(banner, /let rewardInProgress=false/);
  assert.match(banner, /async function load\(\)\s*\{\s*if\(rewardInProgress\)return/);
  assert.match(banner, /await response\.json\(\);if\(rewardInProgress\)return/);
  assert.match(banner, /if \(reward\.disabled \|\| rewardInProgress\) return/);
  assert.match(banner, /finally \{\s*rewardInProgress = false/);
  assert.match(banner, /if\(document\.hidden\|\|rewardInProgress\)return/);
  assert.match(banner, /function waitForVisibleSeconds\(seconds,onTick\)/);
  assert.match(banner, /if\(!document\.hidden\)elapsed\+=Math\.max\(0,now-last\)/);
  assert.match(banner, /document\.addEventListener\("visibilitychange",onVisibilityChange\)/);
  assert.match(banner, /await waitForVisibleSeconds\(10,/);
});


test("blank and no-destination ad URLs never become same-origin homepage links", async () => {
  const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  const cardHelper = app.slice(app.indexOf("function safeAdUrl"), app.indexOf("function makeAdContent"));
  const bannerStart = app.indexOf("function safeUrl(value)");
  const bannerEnd = app.indexOf("async function load()", bannerStart);
  const bannerHelper = app.slice(bannerStart, bannerEnd);
  assert.match(cardHelper, /String\(value \?\? ""\)\.trim\(\)/);
  assert.match(cardHelper, /!raw \|\| \["لا يوجد", "none", "null", "undefined"\]/);
  assert.match(bannerHelper, /String\(value\?\?""\)\.trim\(\)/);
  assert.match(bannerHelper, /!raw\|\|\["لا يوجد","none","null","undefined"\]/);
  assert.match(app, /const target = safeAdUrl\(ad\.target_url\);\s*if \(target\) \{/);
  assert.match(app, /const target=safeUrl\(ad\.target_url\|\|""\);\s*if\(target\)\{/);
});
