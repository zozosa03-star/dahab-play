import test from "node:test";
import assert from "node:assert/strict";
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

test("reward endpoints require an authenticated account or owner", async () => {
  const points = await worker.fetch(request("/api/points"), {});
  assert.equal(points.status, 401);
  const rewards = await worker.fetch(request("/api/owner/reward-offers"), {});
  assert.equal(rewards.status, 401);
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
        first: async () => null,
        bind(...values) {
          return {
            first: async () => sql.includes("FROM apps") ? ({ id: values[0], name: "Reviewed App", object_key: "apps/test.apk", status: "pending_review" }) : null,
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
    prepare(sql) {
      return { first: async () => null, bind: (...values) => ({
        first: async () => sql.includes("FROM apps") ? ({ id: values[0], name: "Missing APK", object_key: "apps/missing.apk", status: "pending_review" }) : null,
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


test("Sham Cash payment claims require an authenticated account", async () => {
  const DB = { prepare() { return { bind() { return { first: async () => null }; } }; } };
  const response = await worker.fetch(request("/api/payments/sham-cash/requests", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://dahab-play.test" },
    body: JSON.stringify({
      purpose: "app_submission",
      target_id: "11111111-1111-4111-8111-111111111111",
      provider_reference: "SC-TEST-12345"
    })
  }), { DB });
  assert.equal(response.status, 401);
});

test("only the verified owner can manually verify a Sham Cash payment claim", async () => {
  const statements = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            run: async () => {
              statements.push({ sql, values });
              return { meta: { changes: sql.startsWith("UPDATE payment_requests") ? 1 : 0 } };
            }
          };
        }
      };
    }
  };
  const paymentId = "33333333-3333-4333-8333-333333333333";
  const response = await worker.fetch(request("/api/owner/payments/requests/" + paymentId + "/review", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ status: "verified", note: "تم التحقق من التحويل" })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB
  });
  assert.equal(response.status, 200);
  assert.match(statements[0].sql, /WHERE id=\? AND status='pending'/);
  assert.equal(statements[0].values[0], "verified");
  assert.match(statements[1].sql, /INSERT INTO audit_log/);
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


test("owner saves both payment fees atomically in one D1 batch", async () => {
  const batches = [];
  const DB = {
    prepare(sql) {
      return { bind(...values) { return { sql, values }; } };
    },
    async batch(statements) { batches.push(statements); return []; }
  };
  const response = await worker.fetch(request("/api/owner/payments/fees", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ fees: [
      { fee_key: "app_submission", amount_minor: 5000000 },
      { fee_key: "ad_campaign", amount_minor: 4000000 }
    ] })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB
  });
  assert.equal(response.status, 200);
  assert.equal(batches.length, 1);
  assert.equal(batches[0].length, 4);
  assert.match(batches[0][0].sql, /INSERT INTO commission_settings/);
  assert.deepEqual(batches[0][0].values.slice(0, 2), ["app_submission", 5000000]);
  assert.match(batches[0][2].sql, /INSERT INTO commission_settings/);
  assert.deepEqual(batches[0][2].values.slice(0, 2), ["ad_campaign", 4000000]);
});

test("owner payment fee batch failure does not report a successful partial save", async () => {
  let batchCalls = 0;
  const DB = {
    prepare(sql) { return { bind(...values) { return { sql, values }; } }; },
    async batch() { batchCalls++; throw new Error("D1 batch failed"); }
  };
  const response = await worker.fetch(request("/api/owner/payments/fees", {
    method: "POST",
    headers: { authorization: "Bearer owner-token", "content-type": "application/json" },
    body: JSON.stringify({ fees: [
      { fee_key: "app_submission", amount_minor: 5000000 },
      { fee_key: "ad_campaign", amount_minor: 4000000 }
    ] })
  }), {
    AUTH_ADAPTER: { verifyIdToken: async () => "owner-1" },
    OWNER_UID: "owner-1",
    DB
  });
  assert.equal(response.status, 500);
  assert.equal(batchCalls, 1);
  assert.equal((await response.json()).error, "payment_fee_save_failed");
});


test("Sham Cash payment history requires login", async () => {
  const response = await worker.fetch(request("/api/payments/sham-cash/requests"), {
    headers: { origin: "https://dahab-play.test" }
  }, { DB: { prepare() { return { bind() { return { first: async () => null }; } }; } } });
  assert.equal(response.status, 401);
});

test("Sham Cash payment history is scoped to the authenticated payer", async () => {
  const token = "payment-history-session-token";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const tokenHash = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
  let historyUid = "";
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => sql.includes("FROM auth_sessions") ? { uid: "payer-1", role: "developer", status: "active" } : null,
            all: async () => {
              if (sql.includes("FROM payment_requests WHERE payer_uid=?")) {
                historyUid = values[0];
                return { results: [{ id: "payment-1", purpose: "app_submission", status: "pending" }] };
              }
              return { results: [] };
            }
          };
        }
      };
    }
  };
  const response = await worker.fetch(request("/api/payments/sham-cash/requests", {
    headers: { cookie: "dahab_session=" + token }
  }), { DB });
  assert.equal(response.status, 200);
  assert.equal(historyUid, "payer-1");
  const body = await response.json();
  assert.equal(body.requests[0].id, "payment-1");
});
