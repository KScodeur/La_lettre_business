import { describe, expect, it, vi } from "vitest";

describe("apiService", () => {
  it("logs in and returns user", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ csrfToken: "csrf-test" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            user: { id: "u1", email: "test@example.com", name: "Test", role: "ADVERTISER", credits: 0 },
          }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const { apiService } = await import("../../services/apiService");
    const user = await apiService.auth.login("test@example.com", "password123");

    expect(user.email).toBe("test@example.com");
    expect(fetchMock).toHaveBeenCalled();
  });
});
