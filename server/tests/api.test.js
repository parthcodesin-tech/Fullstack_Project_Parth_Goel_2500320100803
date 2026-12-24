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

test("event API should enforce admin permissions and support student registration", async () => {
  const studentEmail = "integration.student@example.com";

  const studentLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: studentEmail,
      password: "TestPassword123"
    });

  assert.equal(studentLogin.status, 200);
  const studentToken = studentLogin.body.token;

  const adminEmail = "integration.admin@example.com";

  const adminRegistration = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Integration Admin",
      email: adminEmail,
      password: "AdminPassword123"
    });

  assert.equal(adminRegistration.status, 201);

  await mongoose.connection.collection("users").updateOne(
    { email: adminEmail },
    { $set: { role: "admin" } }
  );

  const adminLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: adminEmail,
      password: "AdminPassword123"
    });

  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.token;

  const eventData = {
    title: "Integration Testing Workshop",
    description: "A workshop created during automated integration testing",
    category: "Technology",
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    time: "10:00 AM",
    location: "ABES Engineering College",
    capacity: 10
  };

  const studentCreate = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${studentToken}`)
    .send(eventData);

  assert.equal(studentCreate.status, 403);

  const invalidEvent = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ ...eventData, title: "A" });

  assert.equal(invalidEvent.status, 400);

  const eventCreation = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send(eventData);

  assert.equal(eventCreation.status, 201);
  assert.equal(eventCreation.body.success, true);

  const eventId = eventCreation.body.event._id;

  const registration = await request(app)
    .post(`/api/events/${eventId}/register`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(registration.status, 200);

  const duplicateRegistration = await request(app)
    .post(`/api/events/${eventId}/register`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(duplicateRegistration.status, 409);

  const cancellation = await request(app)
    .delete(`/api/events/${eventId}/register`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(cancellation.status, 200);
});

test("community API should support public joining and protect private communities", async () => {
  const creatorLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: "integration.student@example.com",
      password: "TestPassword123"
    });

  assert.equal(creatorLogin.status, 200);
  const creatorToken = creatorLogin.body.token;

  const secondStudent = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Community Test Student",
      email: "community.student@example.com",
      password: "CommunityPassword123"
    });

  assert.equal(secondStudent.status, 201);
  const secondStudentToken = secondStudent.body.token;

  const publicCommunity = await request(app)
    .post("/api/communities")
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({
      name: "Testing Community",
      description: "A public community for integration testing",
      category: "Technology",
      isPrivate: false
    });

  assert.equal(publicCommunity.status, 201);
  const publicCommunityId = publicCommunity.body.community._id;

  const joinPublic = await request(app)
    .post(`/api/communities/${publicCommunityId}/join`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(joinPublic.status, 200);

  const duplicateJoin = await request(app)
    .post(`/api/communities/${publicCommunityId}/join`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(duplicateJoin.status, 409);

  const privateCommunity = await request(app)
    .post("/api/communities")
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({
      name: "Private Testing Group",
      description: "A private group for access control testing",
      category: "Academic",
      isPrivate: true
    });

  assert.equal(privateCommunity.status, 201);
  const privateCommunityId = privateCommunity.body.community._id;

  const privateView = await request(app)
    .get(`/api/communities/${privateCommunityId}`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(privateView.status, 403);

  const privateJoin = await request(app)
    .post(`/api/communities/${privateCommunityId}/join`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(privateJoin.status, 403);
});

test("post API should support publishing, likes, comments and ownership permissions", async () => {
  const studentLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: "integration.student@example.com",
      password: "TestPassword123"
    });

  const secondStudentLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: "community.student@example.com",
      password: "CommunityPassword123"
    });

  assert.equal(studentLogin.status, 200);
  assert.equal(secondStudentLogin.status, 200);

  const studentToken = studentLogin.body.token;
  const secondStudentToken = secondStudentLogin.body.token;

  const invalidPost = await request(app)
    .post("/api/posts")
    .set("Authorization", `Bearer ${studentToken}`)
    .send({ content: "" });

  assert.equal(invalidPost.status, 400);

  const createdPost = await request(app)
    .post("/api/posts")
    .set("Authorization", `Bearer ${studentToken}`)
    .send({
      content: "Integration test post for the CampusConnect social feed"
    });

  assert.equal(createdPost.status, 201);
  assert.equal(createdPost.body.success, true);

  const postId = createdPost.body.post._id;

  const feed = await request(app)
    .get("/api/posts")
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(feed.status, 200);
  assert.ok(feed.body.posts.some((post) => post._id === postId));

  const firstLike = await request(app)
    .post(`/api/posts/${postId}/like`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(firstLike.status, 200);
  assert.equal(firstLike.body.liked, true);
  assert.equal(firstLike.body.likes, 1);

  const unlike = await request(app)
    .post(`/api/posts/${postId}/like`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(unlike.status, 200);
  assert.equal(unlike.body.liked, false);
  assert.equal(unlike.body.likes, 0);

  const invalidComment = await request(app)
    .post(`/api/posts/${postId}/comments`)
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({ text: "" });

  assert.equal(invalidComment.status, 400);

  const commentResponse = await request(app)
    .post(`/api/posts/${postId}/comments`)
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({
      text: "This is an integration test comment"
    });

  assert.equal(commentResponse.status, 201);
  assert.equal(commentResponse.body.success, true);

  const comment = commentResponse.body.comments.at(-1);
  const commentId = comment._id;

  const unauthorizedPostDelete = await request(app)
    .delete(`/api/posts/${postId}`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(unauthorizedPostDelete.status, 403);

  const commentDelete = await request(app)
    .delete(`/api/posts/${postId}/comments/${commentId}`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(commentDelete.status, 200);

  const secondCommentResponse = await request(app)
    .post(`/api/posts/${postId}/comments`)
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({
      text: "Another comment to test post author permissions"
    });

  assert.equal(secondCommentResponse.status, 201);

  const secondCommentId =
    secondCommentResponse.body.comments.at(-1)._id;

  const authorDeletesComment = await request(app)
    .delete(`/api/posts/${postId}/comments/${secondCommentId}`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(authorDeletesComment.status, 200);

  const postDelete = await request(app)
    .delete(`/api/posts/${postId}`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(postDelete.status, 200);

  const deletedPostLookup = await request(app)
    .get("/api/posts")
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(
    deletedPostLookup.body.posts.some((post) => post._id === postId),
    false
  );
});

test("announcement and notification APIs should enforce permissions and user ownership", async () => {
  const adminLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: "integration.admin@example.com",
      password: "AdminPassword123"
    });

  const studentLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: "integration.student@example.com",
      password: "TestPassword123"
    });

  const secondStudentLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: "community.student@example.com",
      password: "CommunityPassword123"
    });

  assert.equal(adminLogin.status, 200);
  assert.equal(studentLogin.status, 200);
  assert.equal(secondStudentLogin.status, 200);

  const adminToken = adminLogin.body.token;
  const studentToken = studentLogin.body.token;
  const secondStudentToken = secondStudentLogin.body.token;

  const studentCreate = await request(app)
    .post("/api/announcements")
    .set("Authorization", `Bearer ${studentToken}`)
    .send({
      title: "Student announcement attempt",
      content: "Students should not be able to publish announcements",
      category: "general"
    });

  assert.equal(studentCreate.status, 403);

  const invalidAnnouncement = await request(app)
    .post("/api/announcements")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      title: "A",
      content: "Invalid announcement",
      category: "general"
    });

  assert.equal(invalidAnnouncement.status, 400);

  const announcementResponse = await request(app)
    .post("/api/announcements")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      title: "Integration Test Announcement",
      content: "This announcement verifies notification creation and access control",
      category: "academic"
    });

  assert.equal(announcementResponse.status, 201);
  assert.equal(announcementResponse.body.success, true);

  const announcementId =
    announcementResponse.body.announcement._id;

  assert.ok(announcementResponse.body.notificationsCreated >= 3);

  const announcements = await request(app)
    .get("/api/announcements")
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(announcements.status, 200);
  assert.ok(
    announcements.body.announcements.some(
      (item) => item._id === announcementId
    )
  );

  const studentNotifications = await request(app)
    .get("/api/notifications")
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(studentNotifications.status, 200);
  assert.ok(studentNotifications.body.unreadCount >= 1);

  const relatedNotification =
    studentNotifications.body.notifications.find(
      (item) => item.announcement?._id === announcementId
    );

  assert.ok(relatedNotification);

  const secondStudentNotifications = await request(app)
    .get("/api/notifications")
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(secondStudentNotifications.status, 200);

  const secondStudentNotification =
    secondStudentNotifications.body.notifications.find(
      (item) => item.announcement?._id === announcementId
    );

  assert.ok(secondStudentNotification);

  const unauthorizedRead = await request(app)
    .patch(`/api/notifications/${relatedNotification._id}/read`)
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(unauthorizedRead.status, 404);

  const markRead = await request(app)
    .patch(`/api/notifications/${relatedNotification._id}/read`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(markRead.status, 200);
  assert.equal(markRead.body.notification.isRead, true);

  const markAllRead = await request(app)
    .patch("/api/notifications/read-all")
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(markAllRead.status, 200);

  const deleteNotification = await request(app)
    .delete(`/api/notifications/${relatedNotification._id}`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(deleteNotification.status, 200);

  const unauthorizedNotificationDelete = await request(app)
    .delete(`/api/notifications/${secondStudentNotification._id}`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(unauthorizedNotificationDelete.status, 404);

  const studentDeleteAnnouncement = await request(app)
    .delete(`/api/announcements/${announcementId}`)
    .set("Authorization", `Bearer ${studentToken}`);

  assert.equal(studentDeleteAnnouncement.status, 403);

  const adminDeleteAnnouncement = await request(app)
    .delete(`/api/announcements/${announcementId}`)
    .set("Authorization", `Bearer ${adminToken}`);

  assert.equal(adminDeleteAnnouncement.status, 200);

  const remainingNotifications = await request(app)
    .get("/api/notifications")
    .set("Authorization", `Bearer ${secondStudentToken}`);

  assert.equal(remainingNotifications.status, 200);
  assert.equal(
    remainingNotifications.body.notifications.some(
      (item) => item.announcement?._id === announcementId
    ),
    false
  );
});

test("unknown API routes should return a consistent 404 response", async () => {
  const response = await request(app)
    .get("/api/unknown-endpoint");

  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(
    response.body.message,
    "Route not found: GET /api/unknown-endpoint"
  );
});

test("invalid JSON requests should return a consistent 400 response", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send('{"email":');

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, "Invalid JSON payload");
});

test("oversized JSON requests should return a consistent 413 response", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send(JSON.stringify({
      email: "student@example.com",
      password: "x".repeat(11000)
    }));

  assert.equal(response.status, 413);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, "Request body is too large");
});

test("community administration should enforce member management permissions", async () => {
  const creatorLogin = await request(app)
    .post("/api/auth/login")
    .send({
      email: "integration.student@example.com",
      password: "TestPassword123"
    });

  assert.equal(creatorLogin.status, 200);
  const creatorToken = creatorLogin.body.token;

  const adminRegistration = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Community Admin Candidate",
      email: "community.manager@example.com",
      password: "CommunityAdmin123"
    });

  assert.equal(adminRegistration.status, 201);
  const communityAdminToken = adminRegistration.body.token;
  const adminId = adminRegistration.body.user?._id || adminRegistration.body.user?.id;

  const memberRegistration = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Community Member Candidate",
      email: "community.member@example.com",
      password: "CommunityMember123"
    });

  assert.equal(memberRegistration.status, 201);
  const memberToken = memberRegistration.body.token;
  const memberId = memberRegistration.body.user?._id || memberRegistration.body.user?.id;

  const communityResponse = await request(app)
    .post("/api/communities")
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({
      name: "Community Administration Test",
      description: "Testing secure community member administration",
      category: "Technology",
      isPrivate: false
    });

  assert.equal(communityResponse.status, 201);
  const communityId = communityResponse.body.community._id;

  const adminJoin = await request(app)
    .post(`/api/communities/${communityId}/join`)
    .set("Authorization", `Bearer ${communityAdminToken}`);

  assert.equal(adminJoin.status, 200);

  const memberJoin = await request(app)
    .post(`/api/communities/${communityId}/join`)
    .set("Authorization", `Bearer ${memberToken}`);

  assert.equal(memberJoin.status, 200);

  const listing = await request(app)
    .get("/api/communities")
    .set("Authorization", `Bearer ${creatorToken}`);

  assert.equal(listing.status, 200);

  const listedCommunity = listing.body.communities.find(
    (item) => item._id === communityId
  );

  assert.ok(listedCommunity);
  assert.equal(listedCommunity.isMember, true);
  assert.equal(listedCommunity.isAdmin, true);
  assert.equal(listedCommunity.isCreator, true);
  assert.ok(listedCommunity.members.some((member) => member.name === "Community Admin Candidate"));

  const unauthorizedPromotion = await request(app)
    .patch(`/api/communities/${communityId}/members/${memberId}`)
    .set("Authorization", `Bearer ${memberToken}`)
    .send({ action: "promote" });

  assert.equal(unauthorizedPromotion.status, 403);

  const promoteCommunityAdmin = await request(app)
    .patch(`/api/communities/${communityId}/members/${adminId}`)
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({ action: "promote" });

  assert.equal(promoteCommunityAdmin.status, 200);

  const promote = await request(app)
    .patch(`/api/communities/${communityId}/members/${memberId}`)
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({ action: "promote" });

  assert.equal(promote.status, 200);

  const promoteThirdMember = await request(app)
    .patch(`/api/communities/${communityId}/members/${memberId}`)
    .set("Authorization", `Bearer ${communityAdminToken}`)
    .send({ action: "promote" });

  assert.equal(promoteThirdMember.status, 200);

  const demoteMember = await request(app)
    .patch(`/api/communities/${communityId}/members/${memberId}`)
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({ action: "demote" });

  assert.equal(demoteMember.status, 200);

  const demoteCreator = await request(app)
    .patch(`/api/communities/${communityId}/members/${creatorLogin.body.user._id}`)
    .set("Authorization", `Bearer ${communityAdminToken}`)
    .send({ action: "demote" });

  assert.equal(demoteCreator.status, 400);

  const removeMember = await request(app)
    .patch(`/api/communities/${communityId}/members/${memberId}`)
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({ action: "remove" });

  assert.equal(removeMember.status, 200);

  const invalidAction = await request(app)
    .patch(`/api/communities/${communityId}/members/${adminId}`)
    .set("Authorization", `Bearer ${creatorToken}`)
    .send({ action: "invalid" });

  assert.equal(invalidAction.status, 400);
});





