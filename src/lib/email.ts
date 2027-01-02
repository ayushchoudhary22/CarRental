import "server-only";
import nodemailer from "nodemailer";
import { isSmtpConfigured } from "@/lib/env";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";
import { getCompanySettings } from "@/lib/settings";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendMailIfEnabled(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  if (!isSmtpConfigured()) {
    return false;
  }

  const settings = await getCompanySettings();
  if (!settings.enableEmailNotifications) {
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `${settings.companyName} <${settings.email}>`,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return true;
  } catch (err) {
    console.error("Email delivery failed:", err instanceof Error ? err.message : "unknown");
    return false;
  }
}

export async function sendBookingConfirmationEmail(params: {
  to: string;
  customerName: string;
  bookingReference: string;
  vehicleName: string;
  pickupAt: Date;
  returnAt: Date;
  pickupLocation: string;
  destination: string;
  paidPaise: number;
  totalEstimatedPaise: number;
}): Promise<boolean> {
  const subject = `Booking Confirmed: ${params.bookingReference} · YatraMarg Travels`;
  const text = [
    `Dear ${params.customerName},`,
    "",
    `Your full-car rental booking ${params.bookingReference} with YatraMarg Travels is confirmed.`,
    `Vehicle: ${params.vehicleName}`,
    `Pickup: ${formatDateTimeIST(params.pickupAt)} at ${params.pickupLocation}`,
    `Return: ${formatDateTimeIST(params.returnAt)} · Destination: ${params.destination}`,
    `Paid Online: ${formatINRPaise(params.paidPaise)}`,
    `Estimated Total Fare: ${formatINRPaise(params.totalEstimatedPaise)}`,
    "",
    "You can track your booking or download details from My Bookings on YatraMarg Travels.",
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; color: #34261f; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E5DFD3;">
      <p style="font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #894625; margin: 0 0 8px;">YatraMarg Travels · Jaipur</p>
      <h1 style="font-size: 24px; margin: 0 0 16px;">Booking Confirmed: ${escapeHtml(params.bookingReference)}</h1>
      <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6;">Dear ${escapeHtml(params.customerName)},</p>
      <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6;">Your full-car reservation is confirmed.</p>
      <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px; margin: 16px 0;">
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; color: #4B5563;">Vehicle</td><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; text-align: right; font-weight: 600;">${escapeHtml(params.vehicleName)}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; color: #4B5563;">Pickup</td><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; text-align: right;">${escapeHtml(formatDateTimeIST(params.pickupAt))}<br/>${escapeHtml(params.pickupLocation)}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; color: #4B5563;">Return & Destination</td><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; text-align: right;">${escapeHtml(formatDateTimeIST(params.returnAt))}<br/>${escapeHtml(params.destination)}</td></tr>
        <tr><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; color: #4B5563;">Amount Paid</td><td style="padding: 8px 0; border-bottom: 1px solid #E5DFD3; text-align: right; font-weight: 600;">${formatINRPaise(params.paidPaise)}</td></tr>
        <tr><td style="padding: 8px 0; color: #4B5563;">Estimated Total</td><td style="padding: 8px 0; text-align: right; font-weight: 600;">${formatINRPaise(params.totalEstimatedPaise)}</td></tr>
      </table>
    </div>
  `;

  return sendMailIfEnabled({ to: params.to, subject, text, html });
}

export async function sendAccountSecurityEmail(params: {
  to: string;
  subject: string;
  heading: string;
  bodyText: string;
  actionUrl: string;
  actionLabel: string;
}): Promise<boolean> {
  const text = `${params.heading}\n\n${params.bodyText}\n\n${params.actionLabel}: ${params.actionUrl}`;
  const html = `
    <div style="font-family: sans-serif; color: #34261f; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E5DFD3;">
      <p style="font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #894625;">YatraMarg Travels · Account Security</p>
      <h2 style="font-family: Georgia, serif; margin: 8px 0 12px;">${escapeHtml(params.heading)}</h2>
      <p style="font-size: 14px; line-height: 1.6;">${escapeHtml(params.bodyText)}</p>
      <p style="margin: 24px 0;"><a href="${escapeHtml(params.actionUrl)}" style="background: #34261f; color: #FAF8F4; padding: 12px 20px; text-decoration: none; display: inline-block;">${escapeHtml(params.actionLabel)}</a></p>
    </div>
  `;
  return sendMailIfEnabled({ to: params.to, subject: params.subject, text, html });
}
