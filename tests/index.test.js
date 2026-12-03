import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../index.js";

const request = (path, options = {}) =>
  new Request("https://dahab-play.test" + path, options);

test("health endpoint reports the API is alive", async () => {
  const response = await worker.fetch(request("/api/health"), {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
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

test("owner routes reject requests without a verified owner token", async () => {
  const response = await worker.fetch(request("/api/owner/apps", { headers: { authorization: "Bearer owner-token" } }), {});
  assert.equal(response.status, 401);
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
    body: JSON.stringify({ display_name: "Test User", email: "test@example.com", password: "a-very-long-test-password", role: "owner" })
  }), { DB });
  assert.equal(response.status, 201);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);
  assert.match(response.headers.get("set-cookie"), /SameSite=Lax/);
  const body = await response.json();
  assert.equal(body.user.role, "user");
  assert.ok(calls.some(call => /INSERT INTO auth_accounts/.test(call.sql)));
  assert.ok(calls.some(call => /INSERT INTO auth_sessions/.test(call.sql)));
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
            first: async () => null,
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

test("changing a password revokes other sessions but preserves the current session", async () => {
  const salt = "00112233445566778899aabbccddeeff";
  const password = "current-password";
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const saltBytes = new Uint8Array(salt.match(/.{2}/g).map(value => parseInt(value, 16)));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: 100000 }, material, 256);
  const passwordHash = [...new Uint8Array(bits)].map(value => value.toString(16).padStart(2, "0")).join("");
  const token = "a".repeat(64);
  const tokenHash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))]
    .map(value => value.toString(16).padStart(2, "0")).join("");
  const statements = [];
  const DB = {
    prepare(sql) {
      return {
        sql,
        bind(...values) {
          return {
            sql, values,
            first: async () => {
              if (sql.includes("JOIN users u ON u.uid=s.uid")) return { uid: "user-1", display_name: "Test User", role: "user", status: "active" };
              if (sql.includes("SELECT a.uid,a.email,a.password_hash,a.salt")) return { uid: "user-1", email: "test@example.com", password_hash: passwordHash, salt };
              return null;
            },
            run: async () => ({ success: true })
          };
        }
      };
    },
    batch: async items => { statements.push(...items); return { success: true }; }
  };
  const response = await worker.fetch(request("/api/account/settings", {
    method: "PATCH",
    headers: {
      origin: "https://dahab-play.test",
      cookie: "dahab_session=" + token,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      current_password: password,
      display_name: "Test User",
      email: "test@example.com",
      new_password: "new-password-123"
    })
  }), { DB });
  assert.equal(response.status, 200);
  const revoke = statements.find(item => /DELETE FROM auth_sessions WHERE uid=\? AND token_hash<>\?/.test(item.sql));
  assert.ok(revoke, "password changes must revoke other sessions");
  assert.equal(revoke.values[0], "user-1");
  assert.equal(revoke.values[1], tokenHash);
  assert.ok(statements.some(item => /INSERT INTO audit_log/.test(item.sql)));
});

test("skipping the notification prompt still offers exact-alarm permission", async () => {
  const source = await readFile(new URL("../android/app/src/main/java/com/dahabplay/app/MainActivity.java", import.meta.url), "utf8");
  assert.match(source, /setNegativeButton\("ليس الآن"[\s\S]{0,500}mainHandler\.post\(this::requestExactAlarmPermissionIfNeeded\)/);
  assert.match(source, /setOnCancelListener\(dialog -> \{[\s\S]{0,300}mainHandler\.post\(this::requestExactAlarmPermissionIfNeeded\)/);
});

test("banner ads add the missing HTML column before reading existing ads", async () => {
  let hasHtmlCode = false;
  const statements = [];
  const DB = {
    prepare(sql) {
      return {
        all: async () => {
          if (sql === "PRAGMA table_info(ads)") {
            return { results: hasHtmlCode ? [{ name: "id" }, { name: "html_code" }] : [{ name: "id" }] };
          }
          if (sql.includes("SELECT id,title,html_code FROM ads")) {
            assert.equal(hasHtmlCode, true);
            return { results: [{ id: "ad-1", title: "Test banner", html_code: "<div>Banner</div>" }] };
          }
          throw new Error("Unexpected SQL: " + sql);
        },
        run: async () => {
          statements.push(sql);
          if (sql === "ALTER TABLE ads ADD COLUMN html_code TEXT") hasHtmlCode = true;
          return { success: true };
        }
      };
    }
  };
  const response = await worker.fetch(request("/api/ads"), { DB });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ads[0].title, "Test banner");
  assert.ok(statements.includes("ALTER TABLE ads ADD COLUMN html_code TEXT"));
  const schema = await readFile(new URL("../schema.sql", import.meta.url), "utf8");
  assert.match(schema, /CREATE TABLE IF NOT EXISTS ads[\s\S]*?html_code TEXT/);
});

test("2113 catalog accepts verified game pages under /games", async () => {
  const originalFetch = globalThis.fetch;
  const game = {
    name: "Test Game", package: "org.example.testgame", page: "https://h5.2113.net/games/test-game.html",
    category: "Puzzle & Arcade", version: "1.0.0", size: 1024, sha256: "a".repeat(64),
    signers: ["b".repeat(64)], signedBy: "developer", source: "github", license: "MIT",
    trackers: [], antiFeatures: []
  };
  globalThis.fetch = async input => {
    assert.match(String(input), /raw\.githubusercontent\.com\/2113apps\//);
    return new Response(JSON.stringify({ apps: [game] }), { headers: { "content-type": "application/json" } });
  };
  const DB = { prepare(sql) { return { first: async () => ({ total: 0 }) }; } };
  try {
    const response = await worker.fetch(request("/api/owner/apps/2113-catalog", {
      headers: { authorization: "Bearer owner-token" }
    }), { AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.count, 1);
    assert.equal(body.apps[0].name, "Test Game");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("owner 2113 importer accepts a verified game page under /games", async () => {
  const originalFetch = globalThis.fetch;
  const apkBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", apkBytes))]
    .map(value => value.toString(16).padStart(2, "0")).join("");
  const game = {
    name: "Test Game", package: "org.example.testgame", page: "https://h5.2113.net/games/test-game.html",
    category: "Puzzle & Arcade", version: "1.0.0", size: apkBytes.length, sha256,
    signers: ["b".repeat(64)], signedBy: "developer", source: "github", license: "MIT",
    trackers: [], antiFeatures: []
  };
  globalThis.fetch = async input => {
    const url = String(input);
    if (url.includes("raw.githubusercontent.com/2113apps/")) return new Response(JSON.stringify({ apps: [game] }));
    if (url === game.page) return new Response('<a href="https://h5-dl.2113.net/test-game.apk">Download</a>');
    if (url.startsWith("https://h5-dl.2113.net/")) return new Response(apkBytes, { headers: { "content-length": String(apkBytes.length) } });
    throw new Error("unexpected fetch " + url);
  };
  const statements = [];
  let stored = false;
  const DB = {
    prepare(sql) {
      return {
        all: async () => ({ results: ["id", "package_name", "source_url", "source_kind", "source_label", "license"].map(name => ({ name })) }),
        run: async () => { statements.push({ sql, values: [] }); return { success: true }; },
        bind(...values) {
          return {
            first: async () => null,
            run: async () => { statements.push({ sql, values }); return { success: true }; }
          };
        }
      };
    }
  };
  try {
    const response = await worker.fetch(request("/api/owner/apps/import-2113", {
      method: "POST", headers: { "content-type": "application/json", authorization: "Bearer owner-token" },
      body: JSON.stringify({ package_name: game.package })
    }), {
      AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" }, OWNER_UID: "owner-1", DB,
      APP_FILES: { put: async (_key, _body, options) => { stored = true; assert.equal(options.customMetadata.sha256, sha256); }, delete: async () => {} }
    });
    assert.equal(response.status, 201);
    assert.equal(stored, true);
    assert.ok(statements.some(item => /INSERT INTO apps/.test(item.sql) && item.sql.includes("'2113'")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("F-Droid search proxy returns display-only cards with official package links", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async input => {
    requestedUrl = String(input);
    return new Response(JSON.stringify({
      apps: [
        { packageName: "org.example.chess", name: "Chess", summary: "Open chess game", category: "Games", icon: "/repo/icons-640/org.example.chess.png" },
        { packageName: "not a package", name: "Invalid result" }
      ]
    }), { headers: { "content-type": "application/json" } });
  };
  try {
    const response = await worker.fetch(request("/api/fdroid/search?q=chess"), {});
    assert.equal(response.status, 200);
    assert.match(requestedUrl, /^https:\/\/search\.f-droid\.org\/api\/search_apps\?q=chess$/);
    const body = await response.json();
    assert.equal(body.apps.length, 1);
    assert.equal(body.apps[0].name, "Chess");
    assert.equal(body.apps[0].category, "ألعاب");
    assert.equal(body.apps[0].source_url, "https://f-droid.org/packages/org.example.chess/");
    assert.equal(body.apps[0].source_kind, "fdroid");
    assert.equal(body.apps[0].download_url, undefined);
    assert.equal(body.apps[0].icon_url, "https://f-droid.org/repo/icons-640/org.example.chess.png");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
