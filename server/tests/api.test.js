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

import adminOnly from "../src/middleware/adminMiddleware.js";

test("POST /api/auth/register should reject invalid registration data", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "P",
      email: "invalid-email",
      password: "123"
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, "Invalid registration details");
});

test("POST /api/auth/login should reject invalid email", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "invalid-email",
      password: "password123"
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("GET /api/auth/me should reject malformed bearer tokens", async () => {
  const response = await request(app)
    .get("/api/auth/me")
    .set("Authorization", "Bearer invalid-token");

  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});

test("adminOnly should reject student accounts", () => {
  const req = { user: { role: "student" } };
  let statusCode;
  let responseBody;
  let nextCalled = false;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  adminOnly(req, res, () => {
    nextCalled = true;
  });

  assert.equal(statusCode, 403);
  assert.equal(responseBody.message, "Admin access required");
  assert.equal(nextCalled, false);
});

test("adminOnly should allow admin accounts", () => {
  const req = { user: { role: "admin" } };
  let nextCalled = false;

  const res = {
    status() {
      throw new Error("Unexpected authorization rejection");
    },
    json() {
      throw new Error("Unexpected response");
    }
  };

  adminOnly(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { before, after } from "node:test";

let mongoServer;

before(async () => {
  process.env.JWT_SECRET = "campusconnect-test-secret-only";

  mongoServer = await MongoMemoryServer.create();

  await mongoose.connect(mongoServer.getUri(), {
    dbName: "campusconnect_test"
  });
});

after(async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }
});

test("authentication integration should register, login and reject invalid credentials", async () => {
  const userDetails = {
    name: "Test Student",
    email: "integration.student@example.com",
    password: "TestPassword123",
    department: "CSE",
    year: 2
  };

  const registration = await request(app)
    .post("/api/auth/register")
    .send(userDetails);

  assert.equal(registration.status, 201);
  assert.equal(registration.body.success, true);
  assert.equal(registration.body.user.email, userDetails.email);
  assert.equal(registration.body.user.role, "student");
  assert.ok(registration.body.token);
  assert.equal(registration.body.user.password, undefined);

  const duplicateRegistration = await request(app)
    .post("/api/auth/register")
    .send(userDetails);

  assert.equal(duplicateRegistration.status, 409);

  const login = await request(app)
    .post("/api/auth/login")
    .send({
      email: userDetails.email,
      password: userDetails.password
    });

  assert.equal(login.status, 200);
  assert.equal(login.body.success, true);
  assert.ok(login.body.token);

  const incorrectLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: userDetails.email,
      password: "WrongPassword123"
    });

  assert.equal(incorrectLogin.status, 401);

  const currentUser = await request(app)
    .get("/api/auth/me")
    .set("Authorization", `Bearer ${login.body.token}`);

  assert.equal(currentUser.status, 200);
  assert.equal(currentUser.body.user.email, userDetails.email);
});
