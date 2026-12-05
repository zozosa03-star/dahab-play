import test from "node:test";
import assert from "node:assert/strict";
import worker from "../index.js";

const request = (path, options = {}) => new Request("https://dahab-play.test" + path, options);
const ownerEnv = DB => ({
  DB,
  AUTH_ADAPTER: { verifyIdToken: async token => token === "owner-token" ? "owner-1" : null },
  OWNER_UID: "owner-1"
});

test("public cloud config fails closed when D1 is unavailable", async () => {
  const response = await worker.fetch(request("/api/public/config"), {});
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error, "database_unavailable");
});

test("public cloud config returns safe defaults and a short public cache policy", async () => {
  const DB = {
    prepare(sql) {
      assert.match(sql, /SELECT config_json,updated_at FROM owner_cloud_config/);
      return { first: async () => null };
    }
  };
  const response = await worker.fetch(request("/api/public/config"), { DB });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") || "", /max-age=30/);
  const body = await response.json();
  assert.equal(body.config.version, 1);
  assert.equal(body.config.home.mode, "ads_only");
  assert.deepEqual(body.config.navigation.sections, ["home", "apps", "games"]);
  assert.deepEqual(body.config.navigation.categories, ["تواصل", "ألعاب", "أدوات", "تعليم", "تعديل", "ترفيه", "كتب", "تسوق", "خدمات", "سفر", "رياضة"]);
});

test("owner cloud config defaults match the public storefront theme and ad palette", async () => {
  const DB = {
    prepare(sql) {
      assert.match(sql, /SELECT config_json,updated_at FROM owner_cloud_config/);
      return { first: async () => null };
    }
  };
  const response = await worker.fetch(request("/api/owner/cloud-config", {
    headers: { authorization: "Bearer owner-token" }
  }), ownerEnv(DB));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.config.appearance, {
    accentColor: "#D4AF37",
    primaryColor: "#073D35",
    backgroundColor: "#10100F",
    surfaceColor: "#1B1A17",
    textColor: "#F8F5ED",
    theme: "dark"
  });
  assert.deepEqual(body.config.advertising, {
    textColor: "#FFFFFF",
    backgroundColor: "#073D35",
    highlightColor: "#D4AF37"
  });
});

test("owner cloud config cannot be read without an owner session", async () => {
  const response = await worker.fetch(request("/api/owner/cloud-config"), {});
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.equal(body.error, "unauthorized");
});

test("owner cloud config rejects unsupported home modes without writing", async () => {
  let writes = 0;
  const DB = {
    prepare() {
      return { bind() { return { run: async () => { writes++; return { success: true }; } }; } };
    }
  };
  const response = await worker.fetch(request("/api/owner/cloud-config", {
    method: "PUT",
    headers: {
      authorization: "Bearer owner-token",
      origin: "https://dahab-play.test",
      "content-type": "application/json"
    },
    body: JSON.stringify({ config: { version: 1, home: { mode: "app_catalog" } } })
  }), ownerEnv(DB));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_home_mode");
  assert.equal(writes, 0);
});

test("owner cloud config rejects unknown or duplicate storefront categories without writing", async () => {
  let writes = 0;
  const DB = {
    prepare() {
      return { bind() { return { run: async () => { writes++; return { success: true }; } }; } };
    }
  };
  const response = await worker.fetch(request("/api/owner/cloud-config", {
    method: "PUT",
    headers: {
      authorization: "Bearer owner-token",
      origin: "https://dahab-play.test",
      "content-type": "application/json"
    },
    body: JSON.stringify({ config: { version: 1, navigation: { categories: ["تواصل", "تصنيف غير معروف"] } } })
  }), ownerEnv(DB));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_categories");
  assert.equal(writes, 0);
});

test("owner cloud config rejects unknown or duplicate home ad modules without writing", async () => {
  for (const modules of [["text", "unknown"], ["video", "video"], "video"]) {
    let writes = 0;
    const DB = {
      prepare() {
        return { bind() { return { run: async () => { writes++; return { success: true }; } }; } };
      }
    };
    const response = await worker.fetch(request("/api/owner/cloud-config", {
      method: "PUT",
      headers: {
        authorization: "Bearer owner-token",
        origin: "https://dahab-play.test",
        "content-type": "application/json"
      },
      body: JSON.stringify({ config: { version: 1, home: { mode: "ads_only", modules } } })
    }), ownerEnv(DB));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "invalid_home_modules");
    assert.equal(writes, 0);
  }
});

test("owner cloud config rejects invalid HEX colors and theme modes without writing", async () => {
  for (const [appearance, expectedError] of [
    [{ accentColor: "gold", theme: "dark" }, "invalid_colors"],
    [{ accentColor: "#D4AF37", theme: "neon" }, "invalid_theme"]
  ]) {
    let writes = 0;
    const DB = {
      prepare() {
        return { bind() { return { run: async () => { writes++; return { success: true }; } }; } };
      }
    };
    const response = await worker.fetch(request("/api/owner/cloud-config", {
      method: "PUT",
      headers: {
        authorization: "Bearer owner-token",
        origin: "https://dahab-play.test",
        "content-type": "application/json"
      },
      body: JSON.stringify({ config: { version: 1, appearance } })
    }), ownerEnv(DB));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, expectedError);
    assert.equal(writes, 0);
  }
});
test("owner cloud config persists versioned settings and records an audit event", async () => {
  const writes = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            run: async () => {
              writes.push({ sql, values });
              return { success: true, meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
  const config = {
    version: 1,
    appearance: { primaryColor: "#073D35", accentColor: "#D4AF37" },
    home: { mode: "ads_only", modules: ["text", "image_slider"] },
    navigation: { sections: ["home", "apps", "games"] }
  };
  const response = await worker.fetch(request("/api/owner/cloud-config", {
    method: "PUT",
    headers: {
      authorization: "Bearer owner-token",
      origin: "https://dahab-play.test",
      "content-type": "application/json"
    },
    body: JSON.stringify({ config })
  }), ownerEnv(DB));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
  const save = writes.find(item => /INSERT INTO owner_cloud_config/.test(item.sql));
  assert.ok(save);
  assert.equal(save.values[0], JSON.stringify(config));
  assert.equal(save.values[1], "owner-1");
  assert.ok(writes.some(item => /INSERT INTO audit_log/.test(item.sql)));
});
