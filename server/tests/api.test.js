import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app.js";

test("GET / should return API health status", async () => {
  const response = await request(app).get("/");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.message, "CampusConnect API is running");
});

const protectedEndpoints = [
  ["GET", "/api/auth/me"],
  ["GET", "/api/events"],
  ["GET", "/api/communities"],
  ["GET", "/api/posts"],
  ["GET", "/api/profile/me"],
  ["GET", "/api/admin/dashboard"],
  ["GET", "/api/announcements"],
  ["GET", "/api/notifications"]
];

for (const [method, endpoint] of protectedEndpoints) {
  test(`${method} ${endpoint} should reject unauthenticated requests`, async () => {
    const response = await request(app)[method.toLowerCase()](endpoint);

    assert.equal(response.status, 401);
  });
}
