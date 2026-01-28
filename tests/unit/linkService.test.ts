import crypto from "crypto";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("../../server/src/db/prisma", () => ({
  prisma: {
    trackedLink: {
      create: vi.fn(),
    },
  },
}));

describe("linkService", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.PUBLIC_ASSET_BASE_URL = "https://cdn.example.com";
    process.env.CORS_ORIGIN = "https://fallback.example.com";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates tracked links using the public asset base URL", async () => {
    const randomSpy = vi.spyOn(crypto, "randomBytes").mockReturnValue(Buffer.from("0011223344556677", "hex"));
    const { generateTrackedLink } = await import("../../server/src/services/linkService.js");
    const { prisma } = await import("../../server/src/db/prisma.js");
    const createMock = prisma.trackedLink.create as ReturnType<typeof vi.fn>;
    createMock.mockResolvedValueOnce({ id: "0011223344556677" });

    const link = await generateTrackedLink("https://example.com", "sub-123", "job-abc");

    expect(link).toBe("https://cdn.example.com/analytics/l/0011223344556677");
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          subscriberId: "sub-123",
          jobId: "job-abc",
          originalUrl: "https://example.com",
        }),
      }),
    );
    randomSpy.mockRestore();
  });

  it("falls back to CORS_ORIGIN when no public asset URL is set", async () => {
    delete process.env.PUBLIC_ASSET_BASE_URL;
    const randomSpy = vi.spyOn(crypto, "randomBytes").mockReturnValue(Buffer.from("ffeeddccbbaa9988", "hex"));
    const { generateTrackedLink } = await import("../../server/src/services/linkService.js");
    const { prisma } = await import("../../server/src/db/prisma.js");
    const createMock = prisma.trackedLink.create as ReturnType<typeof vi.fn>;
    createMock.mockResolvedValueOnce({ id: "ffeeddccbbaa9988" });

    const link = await generateTrackedLink("https://example.com/path", "sub-999", "job-999");

    expect(link).toBe("https://fallback.example.com/analytics/l/ffeeddccbbaa9988");
    randomSpy.mockRestore();
  });
});
