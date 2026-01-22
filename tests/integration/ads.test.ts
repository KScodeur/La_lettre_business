import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../server/src/app";
import { signToken } from "../../server/src/middleware/auth";

const mockAd = {
  id: "ad-1",
  userId: "user-1",
  title: "Test Ad",
  body: "Body",
  department: "75",
  sector: "Tech",
  status: "PENDING",
  clicks: 0,
  ctr: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
};

vi.mock("../../server/src/db/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: vi.fn().mockResolvedValue({ status: "ACTIVE" }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    ad: {
      findMany: vi.fn().mockResolvedValue([mockAd]),
      create: vi.fn().mockResolvedValue(mockAd),
    },
    $transaction: vi.fn(async (fn: any) =>
      fn({
        user: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
        ad: { create: vi.fn().mockResolvedValue(mockAd) },
      }),
    ),
  },
}));

describe("ads routes", () => {
  it("lists ads for authenticated user", async () => {
    const token = signToken({ sub: "user-1", role: "ADVERTISER" });
    const app = createApp();
    const response = await request(app).get("/ads").set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
  });

  it("creates an ad with credits", async () => {
    const token = signToken({ sub: "user-1", role: "ADVERTISER" });
    const app = createApp();
    const agent = request.agent(app);
    const csrf = await agent.get("/auth/csrf");

    const response = await agent
      .post("/ads")
      .set("Authorization", `Bearer ${token}`)
      .set("X-CSRF-Token", csrf.body.csrfToken)
      .send({
        title: "Test Ad",
        body: "Body content for test",
        department: "75",
        sector: "Tech",
      });

    expect(response.status).toBe(201);
  });
});
