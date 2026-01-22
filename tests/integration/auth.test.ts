import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../server/src/app";

const mockUser = {
  id: "user-1",
  email: "test@example.com",
  name: "Test",
  role: "ADVERTISER",
  credits: 0,
  passwordHash: "hashed",
};

vi.mock("bcryptjs", () => ({
  default: {
    compare: vi.fn().mockResolvedValue(true),
    hash: vi.fn().mockResolvedValue("hashed"),
  },
}));

vi.mock("../../server/src/db/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn().mockResolvedValue(mockUser),
    },
  },
}));

describe("auth routes", () => {
  it("logs in with valid credentials", async () => {
    const { prisma } = await import("../../server/src/db/prisma.js");
    (prisma.user.findUnique as any).mockResolvedValueOnce(mockUser);

    const app = createApp();
    const agent = request.agent(app);
    const csrf = await agent.get("/auth/csrf");

    const response = await agent
      .post("/auth/login")
      .set("X-CSRF-Token", csrf.body.csrfToken)
      .send({ email: "test@example.com", password: "password123" });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe("test@example.com");
  });

  it("rejects invalid credentials", async () => {
    const { prisma } = await import("../../server/src/db/prisma.js");
    (prisma.user.findUnique as any).mockResolvedValueOnce(null);

    const app = createApp();
    const agent = request.agent(app);
    const csrf = await agent.get("/auth/csrf");

    const response = await agent
      .post("/auth/login")
      .set("X-CSRF-Token", csrf.body.csrfToken)
      .send({ email: "missing@example.com", password: "password123" });

    expect(response.status).toBe(401);
  });

  it("registers a new user", async () => {
    const { prisma } = await import("../../server/src/db/prisma.js");
    (prisma.user.findUnique as any).mockResolvedValueOnce(null);

    const app = createApp();
    const agent = request.agent(app);
    const csrf = await agent.get("/auth/csrf");

    const response = await agent
      .post("/auth/register")
      .set("X-CSRF-Token", csrf.body.csrfToken)
      .send({ email: "new@example.com", password: "password123", name: "New User" });

    expect(response.status).toBe(201);
  });
});
