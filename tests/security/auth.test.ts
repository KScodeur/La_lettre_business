import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../server/src/app";

describe("security checks", () => {
  it("rejects unauthenticated access to protected routes", async () => {
    const app = createApp();
    const response = await request(app).get("/ads");
    expect(response.status).toBe(401);
  });

  it("rejects unauthenticated profile access", async () => {
    const app = createApp();
    const response = await request(app).get("/users/me");
    expect(response.status).toBe(401);
  });
});
