import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../server/src/app";
import { signToken } from "../../server/src/middleware/auth";

vi.mock("../../server/src/db/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: vi.fn().mockResolvedValue({ status: "ACTIVE" }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    ad: {
      create: vi.fn().mockResolvedValue({ id: "ad-1" }),
    },
    $transaction: vi.fn(async (fn: any) =>
      fn({
        user: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
        ad: { create: vi.fn().mockResolvedValue({ id: "ad-1" }) },
      }),
    ),
  },
}));

describe("csrf protection", () => {
  it("rejects POST without csrf token", async () => {
    const token = signToken({ sub: "user-1", role: "ADVERTISER" });
    const app = createApp();
    const response = await request(app)
      .post("/ads")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Test Ad",
        body: "Body content for test",
        department: "75",
        sector: "Tech",
      });

    expect(response.status).toBe(403);
  });
});
