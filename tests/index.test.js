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
