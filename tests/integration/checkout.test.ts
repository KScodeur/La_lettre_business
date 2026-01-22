import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../server/src/app";

describe("checkout routes", () => {
  it("rejects unauthenticated checkout", async () => {
    const app = createApp();
    const response = await request(app)
      .post("/checkout/pack")
      .send({ packId: "pack-1" });

    expect(response.status).toBe(401);
  });
});
