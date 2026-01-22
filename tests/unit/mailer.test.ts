import { describe, expect, it } from "vitest";
import { sendMail } from "../../server/src/services/mailer";

describe("mailer", () => {
  it("throws when SMTP config is missing", async () => {
    await expect(
      sendMail({ from: "test@example.com", to: "to@example.com", subject: "Test", text: "Hi" }),
    ).rejects.toThrow("SMTP configuration missing");
  });
});
