import test from "node:test";
import assert from "node:assert/strict";
import worker from "../index.js";

const request = (path, options = {}) => new Request("https://dahab-play.test" + path, options);

test("public cloud config fails closed when D1 is unavailable", async () => {
  const response = await worker.fetch(request("/api/public/config"), {});
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error, "database_unavailable");
});

test("owner cloud config cannot be read without an owner session", async () => {
  const response = await worker.fetch(request("/api/owner/cloud-config"), {});
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.equal(body.error, "unauthorized");
});
