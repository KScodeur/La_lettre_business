import { describe, expect, it, vi } from "vitest";

vi.mock("../../services/apiService", () => ({
  apiService: {
    auth: {
      csrf: () => Promise.resolve({ csrfToken: "test-token" }),
    },
  },
}));

describe("aiService", () => {
  it("returns variants from API", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve([
          { title: "A", body: "B", cta: "C" },
          { title: "D", body: "E", cta: "F" },
          { title: "G", body: "H", cta: "I" },
        ]),
    });
    vi.stubGlobal("fetch", mockFetch);

    const { aiService } = await import("../../services/aiService");
    const variants = await aiService.generateVariants("Tech", "75");

    expect(variants).toHaveLength(3);
    expect(mockFetch).toHaveBeenCalled();
  });
});
