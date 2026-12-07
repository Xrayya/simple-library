import { describe, it, expect, afterEach } from "bun:test";
import app from "../../src/index";
import { cleanupTestData } from "../test-utils";

describe("Auth Routes Integration", () => {
  const createdUserIds: string[] = [];

  afterEach(async () => {
    await cleanupTestData({
      userIds: [...createdUserIds],
    });
    createdUserIds.length = 0;
  });

  describe("POST /auth/register", () => {
    it("should successfully register a member patron with role 0 by default", async () => {
      const email = `patron_${Date.now()}@example.com`;
      const username = `patron_${Date.now()}`;

      const res = await app.request("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          password: "password123",
        }),
      });

      expect(res.status).toBe(201);
      const data = (await res.json()) as { user: { id: string; role: number; email: string } };
      expect(data.user).toBeDefined();
      expect(data.user.id).toBeDefined();
      expect(data.user.email).toBe(email);
      expect(data.user.role).toBe(0);

      createdUserIds.push(data.user.id);
    });

    it("should successfully register an admin with role 1 when requested", async () => {
      const email = `admin_${Date.now()}@example.com`;
      const username = `admin_${Date.now()}`;

      const res = await app.request("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          password: "password123",
          role: 1,
        }),
      });

      expect(res.status).toBe(201);
      const data = (await res.json()) as { user: { id: string; role: number; email: string } };
      expect(data.user).toBeDefined();
      expect(data.user.id).toBeDefined();
      expect(data.user.email).toBe(email);
      expect(data.user.role).toBe(1);

      createdUserIds.push(data.user.id);
    });

    it("should reject duplicate email with 409 Conflict", async () => {
      const email = `duplicate_${Date.now()}@example.com`;
      const username1 = `dup1_${Date.now()}`;
      const username2 = `dup2_${Date.now()}`;

      const firstRes = await app.request("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username1,
          email,
          password: "password123",
        }),
      });
      expect(firstRes.status).toBe(201);
      const firstData = (await firstRes.json()) as { user: { id: string } };
      createdUserIds.push(firstData.user.id);

      const secondRes = await app.request("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username2,
          email,
          password: "password123",
        }),
      });
      expect(secondRes.status).toBe(409);
    });
  });
});
