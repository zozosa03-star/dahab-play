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
  const response = await worker.fetch(request("/api/owner/apps"), {});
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
  assert.match(storedKey, /^apps\\/[0-9a-f-]+\\.apk$/i);
  const body = await response.json();
  assert.equal(body.app.status, "pending_review");
});

test("download route does not expose unapproved or invalid app ids", async () => {
  const response = await worker.fetch(request("/api/apps/not-an-id/download"), {});
  assert.equal(response.status, 404);
});
