import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../server/src/app";
import { signToken } from "../../server/src/middleware/auth";

vi.mock("../../server/src/db/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: vi.fn().mockResolvedValue({
        id: "user-1",
        email: "test@example.com",
        name: "Test",
        role: "ADVERTISER",
        credits: 2,
        status: "ACTIVE",
      }),
      update: vi.fn().mockResolvedValue({
        id: "user-1",
        email: "test@example.com",
        name: "Updated",
        role: "ADVERTISER",
        credits: 2,
        status: "ACTIVE",
      }),
    },
  },
}));

describe("users routes", () => {
  it("returns current user profile", async () => {
    const token = signToken({ sub: "user-1", role: "ADVERTISER" });
    const app = createApp();
    const response = await request(app).get("/users/me").set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.email).toBe("test@example.com");
  });
});
