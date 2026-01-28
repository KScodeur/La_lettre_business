import { config } from "../config.js";
import { sendEmail } from "./emailService.js";
import { logger } from "../logger.js";

export const sendAlertToAdmin = async (message: string) => {
  logger.warn({ message }, "admin alert");
  const recipients = config.ADMIN_ALERT_RECIPIENTS?.split(",").map((candidate) => candidate.trim()).filter(Boolean);
  if (!recipients || recipients.length === 0) {
    return;
  }

  try {
    await sendEmail({
      to: recipients,
      subject: `🚨 Alert: ${message}`,
      html: `<p>${message}</p><p>Timestamp: ${new Date().toISOString()}</p>`,
    });
  } catch (error) {
    logger.error({ error }, "failed to send admin alert email");
  }
};
