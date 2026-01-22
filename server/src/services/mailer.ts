import nodemailer from "nodemailer";
import { config } from "../config.js";

let transporter: nodemailer.Transporter | null = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (!config.SMTP_HOST || !config.SMTP_PORT || !config.SMTP_FROM) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    auth:
      config.SMTP_USER && config.SMTP_PASS
        ? {
            user: config.SMTP_USER,
            pass: config.SMTP_PASS,
          }
        : undefined,
  });

  return transporter;
};

export const sendMail = async (options: nodemailer.SendMailOptions) => {
  const activeTransporter = getTransporter();
  if (!activeTransporter) {
    throw new Error("SMTP configuration missing");
  }
  return activeTransporter.sendMail(options);
};
