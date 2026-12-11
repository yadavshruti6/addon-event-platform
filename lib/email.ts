import "server-only";
import nodemailer from "nodemailer";
import { prisma } from "./prisma";

export type ConfirmationEmail = {
  to: string;
  subject: string;
  body: string; // plain text
  html?: string;
  eventId?: string;
  registrationId?: string;
};

/**
 * Send a confirmation email.
 * - If SMTP_* env vars are set, send for real via Nodemailer and log status SENT.
 * - Otherwise (sandbox mode, allowed by the brief) record the email in the
 *   EmailLog table with status LOGGED so organizers can see exactly what
 *   would have been sent. Never throws — email must not break registration.
 */
export async function sendConfirmationEmail(email: ConfirmationEmail): Promise<void> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  let status = "LOGGED";
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT || 587),
        secure: Number(SMTP_PORT) === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      });
      await transporter.sendMail({
        from: SMTP_FROM || SMTP_USER,
        to: email.to,
        subject: email.subject,
        text: email.body,
        html: email.html || email.body.replace(/\n/g, "<br/>"),
      });
      status = "SENT";
    } catch (err) {
      console.error("SMTP send failed, falling back to log:", err);
      status = "LOGGED";
    }
  }
  try {
    await prisma.emailLog.create({
      data: {
        eventId: email.eventId ?? null,
        registrationId: email.registrationId ?? null,
        to: email.to,
        subject: email.subject,
        body: email.body,
        status,
      },
    });
  } catch (err) {
    console.error("Failed to write EmailLog:", err);
  }
}
