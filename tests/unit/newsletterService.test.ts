import { describe, expect, it, vi } from "vitest";

vi.mock("../../server/src/services/mailer", () => ({
  sendMail: vi.fn().mockResolvedValue(undefined),
}));

describe("newsletterService", () => {
  it("requires configured recipients", async () => {
    vi.resetModules();
    delete process.env.NEWSLETTER_TEST_RECIPIENTS;
    const { sendNewsletterEmail } = await import("../../server/src/services/newsletterService");

    await expect(
      sendNewsletterEmail({
        id: "job_1",
        config: { country: "FR" },
        items: [],
      } as any),
    ).rejects.toThrow("NEWSLETTER_TEST_RECIPIENTS not configured");
  });

  it("sends email when recipients configured", async () => {
    vi.resetModules();
    process.env.NEWSLETTER_TEST_RECIPIENTS = "admin@example.com";
    process.env.SMTP_FROM = "noreply@example.com";
    const { sendNewsletterEmail } = await import("../../server/src/services/newsletterService");
    const { sendMail } = await import("../../server/src/services/mailer");

    await sendNewsletterEmail({
      id: "job_2",
      config: { country: "FR" },
      items: [
        {
          type: "CLIENT",
          ad: { title: "Ad", body: "Body", targetUrl: "https://example.com", ctaText: "Go" },
        },
      ],
    } as any);

    expect(sendMail).toHaveBeenCalled();
  });
});
