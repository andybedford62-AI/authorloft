/**
 * Email sender using Resend.
 * Requires: RESEND_API_KEY environment variable.
 *
 * If the var is absent the send call is a no-op so the app works
 * without email configured.
 */

import { shippingLines, type ShippingAddress } from "@/lib/shipping-address";
import { Resend } from "resend";
import { prisma } from "./db";
import { sanitize } from "./sanitize";
import { htmlToText } from "./newsletter-format";

const FROM_ADDRESS           = process.env.SMTP_FROM || "AuthorLoft <noreply@authorloft.com>";
const WELCOME_FROM_ADDRESS   = "AuthorLoft <welcome@authorloft.com>";
const BROADCAST_FROM_ADDRESS = "AuthorLoft <hello@authorloft.com>";

export function buildUnsubscribeLink(token: string): string {
  const base = (process.env.NEXTAUTH_URL ?? "https://www.authorloft.com").replace(/\/$/, "");
  return `${base}/api/unsubscribe/platform?token=${token}`;
}

export function buildNewsConfirmLink(token: string): string {
  const base = (process.env.NEXTAUTH_URL ?? "https://www.authorloft.com").replace(/\/$/, "");
  return `${base}/api/news/confirm?token=${token}`;
}

export function buildAuthorNewsletterConfirmLink(token: string): string {
  const base = (process.env.NEXTAUTH_URL ?? "https://www.authorloft.com").replace(/\/$/, "");
  return `${base}/api/newsletter/confirm?token=${token}`;
}

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function isSmtpConfigured() {
  return !!process.env.RESEND_API_KEY;
}

function baseUrl() {
  return (process.env.NEXTAUTH_URL ?? "https://www.authorloft.com").replace(/\/$/, "");
}

export function wrapHtml(title: string, content: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:40px 16px;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;">
        <tr>
          <td style="background:#1e40af;border-radius:12px 12px 0 0;padding:28px 36px;">
            <p style="margin:0;color:#93c5fd;font-size:13px;text-transform:uppercase;letter-spacing:1px;">AuthorLoft</p>
            <p style="margin:6px 0 0;color:#ffffff;font-size:20px;font-weight:700;">${title}</p>
          </td>
        </tr>
        <tr>
          <td style="background:#ffffff;padding:36px;font-size:15px;line-height:1.7;color:#374151;border-radius:0 0 12px 12px;">
            ${content}
            <hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0;" />
            <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">
              This email was sent by AuthorLoft &middot;
              <a href="${baseUrl()}" style="color:#6b7280;">authorloft.com</a>
            </p>
            <p style="margin:6px 0 0;font-size:12px;color:#9ca3af;text-align:center;">
              713 Fish Camp Rd, Chelsea, AL 35043
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export interface MailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  from?: string;
}

// ── Sale notification email (to author) ──────────────────────────────────────

export async function sendSaleNotificationEmail({
  to,
  authorName,
  customerEmail,
  customerName,
  bookTitle,
  itemLabel,
  priceCents,
  orderId,
  shippingAddress,
}: {
  to: string;
  authorName: string;
  customerEmail: string;
  customerName?: string;
  bookTitle: string;
  itemLabel: string;
  priceCents: number;
  orderId: string;
  /** Set for print items: where the author needs to send the copy. */
  shippingAddress?: ShippingAddress | null;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const shipLines = shippingAddress ? shippingLines(shippingAddress) : [];
  const salesUrl = `https://www.${platformDomain}/admin/sales`;
  const dollars = (priceCents / 100).toFixed(2);
  const buyer = customerName ? `${esc(customerName)} (${esc(customerEmail)})` : esc(customerEmail);
  const now = new Date().toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });

  return sendMail({
    to,
    subject: `💰 New sale — ${bookTitle} — $${dollars}`,
    text: [
      `Hi ${authorName},`,
      `You just made a sale!`,
      `Book: ${bookTitle} (${itemLabel})`,
      `Amount: $${dollars}`,
      `Buyer: ${buyer}`,
      ...(shipLines.length ? [`SHIP THIS COPY TO:\n${shipLines.join("\n")}`] : []),
      `Date: ${now}`,
      `View all sales: ${salesUrl}`,
    ].join("\n\n"),
    html: wrapHtml("You just made a sale! 🎉", `
      <p style="margin:0 0 16px;">Hi ${esc(authorName)},</p>
      <p style="margin:0 0 24px;">Great news — someone just purchased one of your books on AuthorLoft!</p>

      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:20px;margin:0 0 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:6px 0;">
              <span style="font-size:13px;color:#6b7280;">Book</span><br/>
              <span style="font-size:15px;font-weight:600;color:#111827;">${esc(bookTitle)}</span>
              <span style="font-size:13px;color:#6b7280;margin-left:8px;">${esc(itemLabel)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #d1fae5;">
              <span style="font-size:13px;color:#6b7280;">Amount</span><br/>
              <span style="font-size:22px;font-weight:700;color:#15803d;">$${dollars}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #d1fae5;">
              <span style="font-size:13px;color:#6b7280;">Buyer</span><br/>
              <span style="font-size:14px;color:#374151;">${buyer}</span>
            </td>
          </tr>
          ${shipLines.length ? `<tr>
            <td style="padding:6px 0;border-top:1px solid #d1fae5;">
              <span style="font-size:13px;color:#6b7280;">Ship this copy to</span><br/>
              <span style="font-size:14px;color:#374151;">${shipLines.map(esc).join("<br/>")}</span>
            </td>
          </tr>` : ""}
          <tr>
            <td style="padding:6px 0;border-top:1px solid #d1fae5;">
              <span style="font-size:13px;color:#6b7280;">Date</span><br/>
              <span style="font-size:14px;color:#374151;">${now}</span>
            </td>
          </tr>
        </table>
      </div>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${salesUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              View Sales Dashboard
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Order ID: <span style="font-family:monospace;">${orderId}</span>
      </p>
    `),
  });
}

// ── Course sale/enrollment notification (to author) — free or paid ───────────

export async function sendCourseSaleNotificationEmail({
  to,
  authorName,
  customerEmail,
  customerName,
  courseTitle,
  priceCents,
  orderId,
}: {
  to: string;
  authorName: string;
  customerEmail: string;
  customerName?: string;
  courseTitle: string;
  priceCents: number;
  orderId?: string;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const salesUrl = `https://www.${platformDomain}/admin/sales`;
  const isFree = priceCents === 0;
  const dollars = (priceCents / 100).toFixed(2);
  const buyer = customerName ? `${esc(customerName)} (${esc(customerEmail)})` : esc(customerEmail);
  const now = new Date().toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });

  return sendMail({
    to,
    subject: isFree ? `🎓 New enrollment — ${courseTitle}` : `💰 New sale — ${courseTitle} — $${dollars}`,
    text: [
      `Hi ${authorName},`,
      isFree ? `Someone just enrolled in your course!` : `You just made a sale!`,
      `Course: ${courseTitle}`,
      isFree ? null : `Amount: $${dollars}`,
      `${isFree ? "Student" : "Buyer"}: ${buyer}`,
      `Date: ${now}`,
      `View all sales: ${salesUrl}`,
    ].filter((line): line is string => line !== null).join("\n\n"),
    html: wrapHtml(isFree ? "New course enrollment! 🎓" : "You just made a sale! 🎉", `
      <p style="margin:0 0 16px;">Hi ${esc(authorName)},</p>
      <p style="margin:0 0 24px;">${isFree ? "Someone just enrolled in your course on AuthorLoft!" : "Great news — someone just purchased your course on AuthorLoft!"}</p>

      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:20px;margin:0 0 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:6px 0;">
              <span style="font-size:13px;color:#6b7280;">Course</span><br/>
              <span style="font-size:15px;font-weight:600;color:#111827;">${esc(courseTitle)}</span>
            </td>
          </tr>
          ${isFree ? "" : `
          <tr>
            <td style="padding:6px 0;border-top:1px solid #d1fae5;">
              <span style="font-size:13px;color:#6b7280;">Amount</span><br/>
              <span style="font-size:22px;font-weight:700;color:#15803d;">$${dollars}</span>
            </td>
          </tr>`}
          <tr>
            <td style="padding:6px 0;border-top:1px solid #d1fae5;">
              <span style="font-size:13px;color:#6b7280;">${isFree ? "Student" : "Buyer"}</span><br/>
              <span style="font-size:14px;color:#374151;">${buyer}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #d1fae5;">
              <span style="font-size:13px;color:#6b7280;">Date</span><br/>
              <span style="font-size:14px;color:#374151;">${now}</span>
            </td>
          </tr>
        </table>
      </div>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${salesUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              View Sales Dashboard
            </a>
          </td>
        </tr>
      </table>
      ${orderId ? `
      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Order ID: <span style="font-family:monospace;">${orderId}</span>
      </p>` : ""}
    `),
  });
}

// ── New signup notification (to super admin) ─────────────────────────────────

export async function sendNewSignupNotificationEmail({
  to,
  authorName,
  authorEmail,
  slug,
  method,
}: {
  to: string;
  authorName: string;
  authorEmail: string;
  slug: string;
  method: "email" | "google";
}) {
  if (!to) return;

  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const profileUrl     = `https://www.${platformDomain}/super-admin/authors`;
  const siteUrl        = `https://${slug}.${platformDomain}`;

  return sendMail({
    to,
    subject: `New signup: ${authorName} (${authorEmail})`,
    text: [
      `A new author just signed up on AuthorLoft.`,
      `Name:   ${authorName}`,
      `Email:  ${authorEmail}`,
      `Site:   ${siteUrl}`,
      `Method: ${method === "google" ? "Google OAuth" : "Email / Password"}`,
      `View all authors: ${profileUrl}`,
    ].join("\n"),
    html: wrapHtml("New Author Signup 🎉", `
      <p style="margin:0 0 16px;">A new author just created an account on AuthorLoft.</p>

      <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:20px;margin:0 0 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:6px 0;">
              <span style="font-size:13px;color:#0369a1;">Name</span><br/>
              <span style="font-size:15px;font-weight:600;color:#111827;">${esc(authorName)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #bae6fd;">
              <span style="font-size:13px;color:#0369a1;">Email</span><br/>
              <span style="font-size:14px;color:#374151;">${esc(authorEmail)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #bae6fd;">
              <span style="font-size:13px;color:#0369a1;">Author Site</span><br/>
              <a href="${siteUrl}" style="font-size:14px;color:#1d4ed8;">${siteUrl}</a>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #bae6fd;">
              <span style="font-size:13px;color:#0369a1;">Signup Method</span><br/>
              <span style="font-size:14px;color:#374151;">${method === "google" ? "Google OAuth" : "Email / Password"}</span>
            </td>
          </tr>
        </table>
      </div>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${profileUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              View All Authors
            </a>
          </td>
        </tr>
      </table>
    `),
  });
}

// ── Transactional helpers ────────────────────────────────────────────────────

export async function sendPasswordResetEmail(to: string, token: string) {
  const resetUrl = `${baseUrl()}/reset-password/${token}`;
  return sendMail({
    to,
    subject: "Reset your AuthorLoft password",
    text: `Reset your password: ${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you didn't request this, ignore this email.`,
    html: wrapHtml("Reset your password", `
      <p style="margin:0 0 16px;">We received a request to reset the password for your AuthorLoft account.</p>
      <p style="margin:0 0 24px;">Click the button below to choose a new password. This link expires in <strong>1 hour</strong>.</p>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 28px;">
            <a href="${resetUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              Reset Password
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 12px;font-size:13px;color:#6b7280;">If the button above doesn't work, paste this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${resetUrl}" style="color:#2563eb;">${resetUrl}</a></p>
      <p style="margin:0;font-size:13px;color:#6b7280;">If you didn't request a password reset, you can safely ignore this email — your password won't change.</p>
    `),
  });
}

const DEFAULT_WELCOME_SUBJECT = "🎉 Welcome to AuthorLoft — your author site is live!";
const DEFAULT_WELCOME_BODY = `Hi {{firstName}},

Congratulations — your AuthorLoft account is active and your author site is already live on the internet.

Your site: {{siteUrl}}

─── Your first 3 steps ───

1. Add your first book, course, or music list — whichever you're here to share. Add it from your dashboard with a cover, description, and buy links (or track links, for music).
2. Personalise your site — Upload your photo, write your bio, and set your accent colour in Appearance.
3. Share your link — Post your site URL on social, add it to your email signature, and tell your audience.

─── When you're ready to grow ───

Your free plan is a great start. Here's what unlocks on Standard ($9.99/mo):
• Sell direct — Keep more revenue. No middlemen.
• Custom domain — Use your own name.com address.
• More room to grow — Add more books, courses, or music lists.

And on Premium ($39.99/mo): unlimited books, courses, and music lists plus full analytics so you can see exactly who's finding you and where they come from.

No pressure — upgrade whenever it makes sense.

Questions? Just reply to this email — we read every one.

— The AuthorLoft Team`;

function substituteVars(template: string, vars: Record<string, string>): string {
  // Case/whitespace-tolerant — {{firstName}}, {{FirstName}}, {{ SITEURL }} all resolve
  const lowerVars: Record<string, string> = {};
  for (const key in vars) lowerVars[key.toLowerCase()] = vars[key];
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key) => lowerVars[key.toLowerCase()] ?? match);
}

function plainTextToHtml(text: string): string {
  return text
    .split("\n")
    .map(line => `<p style="margin:0 0 10px;font-size:14px;color:#374151;line-height:1.6;">${esc(line) || "&nbsp;"}</p>`)
    .join("\n");
}

export async function sendWelcomeEmail(to: string, name: string, slug: string) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const dashboardUrl   = `${baseUrl()}/admin/dashboard`;
  const siteUrl        = `https://${slug}.${platformDomain}`;
  const firstName      = name.split(" ")[0];

  // Load custom template from DB (falls back to default if not set)
  let subject = DEFAULT_WELCOME_SUBJECT;
  let bodyText = DEFAULT_WELCOME_BODY;
  try {
    const config = await prisma.systemConfig.findUnique({
      where:  { id: "main" },
      select: { welcomeEmailSubject: true, welcomeEmailBody: true },
    });
    if (config?.welcomeEmailSubject) subject  = config.welcomeEmailSubject;
    if (config?.welcomeEmailBody)    bodyText = config.welcomeEmailBody;
  } catch {
    // DB unavailable — use defaults
  }

  const vars = { firstName, siteUrl, dashboardUrl };
  const resolvedSubject = substituteVars(subject,  vars);
  const resolvedBody    = substituteVars(bodyText, vars);

  return sendMail({
    to,
    from:    WELCOME_FROM_ADDRESS,
    subject: resolvedSubject,
    text:    resolvedBody,
    html: wrapHtml("Welcome to AuthorLoft! 🎉", `
      ${plainTextToHtml(resolvedBody)}
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:16px 0 8px;">
            <a href="${dashboardUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              Go to My Dashboard
            </a>
          </td>
        </tr>
      </table>
    `),
  });
}

export async function sendVerificationEmail(to: string, token: string) {
  const verifyUrl = `${baseUrl()}/verify-email/${token}`;
  return sendMail({
    to,
    subject: "Verify your AuthorLoft email address",
    text: `Verify your email: ${verifyUrl}\n\nThis link expires in 24 hours.\n\nIf you didn't sign up, ignore this email.`,
    html: wrapHtml("Verify your email address", `
      <p style="margin:0 0 16px;">Welcome to AuthorLoft! We just need to verify your email address to activate your account.</p>
      <p style="margin:0 0 24px;">Click the button below to confirm your email. This link expires in <strong>24 hours</strong>.</p>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 28px;">
            <a href="${verifyUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              Verify My Email
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 12px;font-size:13px;color:#6b7280;">If the button above doesn't work, paste this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${verifyUrl}" style="color:#2563eb;">${verifyUrl}</a></p>
      <p style="margin:0;font-size:13px;color:#6b7280;">If you didn't create an AuthorLoft account, you can safely ignore this email.</p>
    `),
  });
}

// ── AuthorLoft News double opt-in confirmation ────────────────────────────────

export async function sendNewsSubscriptionConfirmationEmail({
  to,
  name,
  confirmUrl,
}: {
  to: string;
  name?: string | null;
  confirmUrl: string;
}) {
  const greeting = name ? `Hi ${esc(name)},` : "Hi there,";
  return sendMail({
    to,
    subject: "Confirm your AuthorLoft News subscription",
    text: `${greeting}\n\nPlease confirm your subscription to AuthorLoft News: ${confirmUrl}\n\nIf you didn't sign up, ignore this email — you won't be subscribed unless you click the link.`,
    html: wrapHtml("Confirm your subscription", `
      <p style="margin:0 0 16px;">${greeting}</p>
      <p style="margin:0 0 24px;">One more step — confirm your email to start receiving AuthorLoft News.</p>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 28px;">
            <a href="${confirmUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              Confirm Subscription
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 12px;font-size:13px;color:#6b7280;">If the button above doesn't work, paste this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${confirmUrl}" style="color:#2563eb;">${confirmUrl}</a></p>
      <p style="margin:0;font-size:13px;color:#6b7280;">If you didn't sign up for AuthorLoft News, you can safely ignore this email — you won't be subscribed unless you click the link above.</p>
    `),
  });
}

// ── Author-site newsletter double opt-in confirmation ─────────────────────────
// Sent from the same address/display-name pattern as the author's actual
// newsletter sends (see buildEmailHtml's fromAddress) so it's recognizable
// when the real newsletter arrives later. Every author's sends share
// noreply@authorloft.com, so an unconfirmed/dirty list on one author's site
// risks deliverability for every other author on the platform -- this closes
// that gap the same way the platform-level News list already was.

export async function sendAuthorNewsletterConfirmationEmail({
  to,
  name,
  authorName,
  confirmUrl,
}: {
  to: string;
  name?: string | null;
  authorName: string;
  confirmUrl: string;
}) {
  const greeting = name ? `Hi ${esc(name)},` : "Hi there,";
  return sendMail({
    to,
    from: `${authorName} via AuthorLoft <noreply@authorloft.com>`,
    subject: `Confirm your subscription to ${authorName}'s newsletter`,
    text: `${greeting}\n\nPlease confirm your subscription to ${authorName}'s newsletter: ${confirmUrl}\n\nIf you didn't sign up, ignore this email — you won't be subscribed unless you click the link.`,
    html: wrapHtml("Confirm your subscription", `
      <p style="margin:0 0 16px;">${greeting}</p>
      <p style="margin:0 0 24px;">One more step — confirm your email to start receiving updates from <strong>${esc(authorName)}</strong>.</p>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 28px;">
            <a href="${confirmUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              Confirm Subscription
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 12px;font-size:13px;color:#6b7280;">If the button above doesn't work, paste this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${confirmUrl}" style="color:#2563eb;">${confirmUrl}</a></p>
      <p style="margin:0;font-size:13px;color:#6b7280;">If you didn't sign up for this newsletter, you can safely ignore this email — you won't be subscribed unless you click the link above.</p>
    `),
  });
}

// ── Order confirmation email (single receipt for all items) ─────────────────

export interface OrderItemForEmail {
  bookTitle: string;
  itemLabel: string;
  downloadUrl: string;
  authorName: string;
  authorSlug: string;
  priceCents: number;
  /** Print copy: shipped by the author, so no download link. */
  isPrint?: boolean;
}

// ── Author thank-you note (shown to buyers in purchase emails) ────────────────

export interface AuthorNote {
  message: string;     // plain text, may contain {{firstName}}
  authorName: string;
}

/**
 * Loads the selling author's thank-you note + the address buyer replies should go to.
 * Returns {} when the author has no note, so purchase emails are unchanged for them
 * (including keeping replies on the platform address).
 */
export async function getBuyerThankYou(authorId: string): Promise<{ authorNote?: AuthorNote; replyTo?: string }> {
  try {
    const a = await prisma.author.findUnique({
      where: { id: authorId },
      select: { thankYouMessage: true, contactEmail: true, email: true, displayName: true, name: true },
    });
    const message = a?.thankYouMessage?.trim();
    if (!a || !message) return {};
    return {
      authorNote: { message, authorName: a.displayName || a.name || "the author" },
      replyTo: a.contactEmail?.trim() || a.email || undefined,
    };
  } catch (e) {
    console.error("[mailer] getBuyerThankYou failed:", e);
    return {}; // never block a purchase email over the optional note
  }
}

function resolveAuthorNote(note: AuthorNote, customerName?: string | null): string {
  const first = customerName?.trim().split(/\s+/)[0] || "there";
  return note.message.replace(/\{\{\s*firstname\s*\}\}/gi, first);
}

function authorNoteHtml(note: AuthorNote | undefined, customerName?: string | null): string {
  if (!note) return "";
  const body = esc(resolveAuthorNote(note, customerName)).replace(/\r?\n/g, "<br/>");
  return `
      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:18px 20px;margin:0 0 24px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;color:#92400e;">A note from ${esc(note.authorName)}</p>
        <p style="margin:0;font-size:14px;line-height:1.7;color:#374151;">${body}</p>
      </div>`;
}

function authorNoteText(note: AuthorNote | undefined, customerName?: string | null): string[] {
  if (!note) return [];
  return [`A note from ${note.authorName}:`, resolveAuthorNote(note, customerName), ``];
}

export async function sendOrderConfirmationEmail({
  to,
  customerName,
  items,
  totalCents,
  discountCents,
  downloadExpiry,
  orderId,
  authorNote,
  replyTo,
  isTest,
}: {
  to: string;
  customerName?: string;
  items: OrderItemForEmail[];
  totalCents: number;
  discountCents: number;
  downloadExpiry: Date;
  orderId: string;
  authorNote?: AuthorNote;
  replyTo?: string;
  /** Author preview of their thank-you note: prefixes the subject, nothing else changes. */
  isTest?: boolean;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const expiryStr = downloadExpiry.toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });
  const greeting = customerName ? `Hi ${esc(customerName)},` : "Hi there,";
  const subtotalStr = (totalCents / 100).toFixed(2);
  const discountStr = discountCents > 0 ? (discountCents / 100).toFixed(2) : null;
  const totalStr = ((totalCents - discountCents) / 100).toFixed(2);

  const itemsHtml = items.map((item, i) => `
    <tr ${i > 0 ? 'style="border-top:1px solid #e5e7eb;"' : ""}>
      <td style="padding:12px 0;">
        <div style="font-weight:600;color:#111827;">${esc(item.bookTitle)}</div>
        <div style="font-size:13px;color:#6b7280;margin:4px 0 8px;">${esc(item.itemLabel)} — ${esc(item.authorName)}</div>
        ${item.isPrint
          ? `<div style="font-size:13px;color:#374151;margin-top:4px;">Printed copy. ${esc(item.authorName)} will ship it to the address you entered at checkout.</div>`
          : `<a href="${item.downloadUrl}"
           style="display:inline-block;background:#3b82f6;color:#ffffff;font-size:13px;font-weight:600;padding:8px 20px;border-radius:6px;text-decoration:none;margin-top:4px;">
          Download
        </a>`}
      </td>
      <td style="padding:12px 0;text-align:right;color:#111827;font-weight:600;">
        $${(item.priceCents / 100).toFixed(2)}
      </td>
    </tr>
  `).join("");

  const itemsText = items.map(item =>
    `${item.bookTitle} (${item.itemLabel})\n  Author: ${item.authorName}\n  Price: $${(item.priceCents / 100).toFixed(2)}\n  ${item.isPrint ? `Printed copy: ${item.authorName} will ship it to the address you entered at checkout.` : `Download: ${item.downloadUrl}`}`
  ).join("\n\n");

  return sendMail({
    to,
    ...(replyTo ? { replyTo } : {}),
    subject: `${isTest ? "[Test] " : ""}Order confirmation #${orderId.slice(-8).toUpperCase()} — AuthorLoft`,
    text: [
      greeting,
      `Thank you for your purchase! Your order has been confirmed.`,
      ``,
      ...authorNoteText(authorNote, customerName),
      `Order #${orderId}`,
      `Date: ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`,
      ``,
      `Items:`,
      itemsText,
      ``,
      `Subtotal: $${subtotalStr}`,
      discountStr ? `Discount: -$${discountStr}` : "",
      `Total: $${totalStr}`,
      ``,
      `Download links expire on ${expiryStr}.`,
      `You can re-download anytime at: https://www.${platformDomain}/orders/lookup`,
    ].filter(Boolean).join("\n"),
    html: wrapHtml("Order Confirmed", `
      <p style="margin:0 0 16px;">${greeting}</p>
      <p style="margin:0 0 24px;">Thank you for your purchase! Your download links are ready below.</p>
      ${authorNoteHtml(authorNote, customerName)}

      <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:16px;margin:0 0 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="font-size:13px;color:#0369a1;">Order #</td>
            <td style="text-align:right;font-size:13px;font-weight:600;color:#0369a1;">${orderId.slice(-8).toUpperCase()}</td>
          </tr>
          <tr style="border-top:1px solid #bae6fd;">
            <td style="padding:6px 0;font-size:13px;color:#0369a1;">Date</td>
            <td style="padding:6px 0;text-align:right;font-size:13px;font-weight:600;color:#0369a1;">
              ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </td>
          </tr>
        </table>
      </div>

      <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#374151;">Your Items:</p>
      <table width="100%" cellpadding="0" cellspacing="0">
        ${itemsHtml}
      </table>

      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin:24px 0;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="font-size:13px;color:#6b7280;">Subtotal</td>
            <td style="text-align:right;font-size:13px;color:#6b7280;">$${subtotalStr}</td>
          </tr>
          ${discountStr ? `
          <tr style="border-top:1px solid #e5e7eb;">
            <td style="padding:6px 0;font-size:13px;color:#16a34a;font-weight:600;">Discount</td>
            <td style="padding:6px 0;text-align:right;font-size:13px;color:#16a34a;font-weight:600;">-$${discountStr}</td>
          </tr>` : ""}
          <tr style="border-top:1px solid #e5e7eb;">
            <td style="padding:8px 0;font-size:15px;font-weight:700;color:#111827;">Total</td>
            <td style="padding:8px 0;text-align:right;font-size:15px;font-weight:700;color:#111827;">$${totalStr}</td>
          </tr>
        </table>
      </div>

      <p style="margin:0 0 16px;font-size:13px;color:#374151;">
        <strong>📥 Download links expire:</strong> ${expiryStr}<br/>
        <strong>💾 Downloads allowed:</strong> 5 per item
      </p>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="https://www.${platformDomain}/orders/lookup"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Re-download Later
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        ${replyTo && authorNote ? `Questions? Reply to this email to reach ${esc(authorNote.authorName)}.` : "Questions? Reply to this email — we're here to help."}
      </p>
    `),
  });
}

// ── Purchase confirmation email (legacy — single item) ───────────────────────

export async function sendPurchaseConfirmationEmail({
  to,
  customerName,
  bookTitle,
  itemLabel,
  downloadUrl,
  downloadExpiry,
  authorName,
  authorSlug,
}: {
  to: string;
  customerName?: string;
  bookTitle: string;
  itemLabel: string;
  downloadUrl: string;
  downloadExpiry: Date;
  authorName: string;
  authorSlug: string;
}) {
  // Delegate to sendOrderConfirmationEmail for consistency
  return sendOrderConfirmationEmail({
    to,
    customerName,
    items: [{
      bookTitle,
      itemLabel,
      downloadUrl,
      authorName,
      authorSlug,
      priceCents: 0, // Price shown per-item doesn't make sense for single item anyway
    }],
    totalCents: 0,
    discountCents: 0,
    downloadExpiry,
    orderId: "",
  });
}

// ── Course access email (to buyer) ──────────────────────────────────────────

export async function sendCourseAccessEmail({
  to,
  customerName,
  courseTitle,
  authorName,
  accessUrl,
  isPaid,
  priceCents,
  authorNote,
  replyTo,
}: {
  to: string;
  customerName?: string;
  courseTitle: string;
  authorName: string;
  accessUrl: string;
  isPaid: boolean;
  priceCents?: number;
  /** Paid purchases only — the caller must not pass this for free enrollments. */
  authorNote?: AuthorNote;
  replyTo?: string;
}) {
  const greeting = customerName ? `Hi ${esc(customerName)},` : "Hi there,";
  const priceStr = isPaid && priceCents ? `$${(priceCents / 100).toFixed(2)}` : "Free";
  const enrollType = isPaid ? "Your purchase is confirmed" : "You're enrolled";

  return sendMail({
    to,
    ...(replyTo ? { replyTo } : {}),
    subject: `Your course access: ${courseTitle} — AuthorLoft`,
    text: [
      greeting,
      ``,
      `${enrollType}! You now have access to "${courseTitle}" by ${authorName}.`,
      ``,
      ...authorNoteText(authorNote, customerName),
      `Access your course here:`,
      accessUrl,
      ``,
      `Enrollment: ${priceStr}`,
      ``,
      `Save this email — use the link above anytime to return to your course.`,
      ``,
      `Questions? Reply to this email — we're here to help.`,
    ].join("\n"),
    html: wrapHtml("Course Access", `
      <p style="margin:0 0 16px;">${greeting}</p>
      <p style="margin:0 0 8px;">${enrollType}! You now have access to:</p>

      <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:20px;margin:0 0 24px;">
        <p style="margin:0 0 4px;font-size:18px;font-weight:700;color:#111827;">${esc(courseTitle)}</p>
        <p style="margin:0;font-size:14px;color:#6b7280;">by ${esc(authorName)}</p>
        <p style="margin:8px 0 0;font-size:13px;color:#0369a1;font-weight:600;">${priceStr}</p>
      </div>
      ${authorNoteHtml(authorNote, customerName)}

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:0 0 24px;">
            <a href="${accessUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              🎓 Access Your Course
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0 0 16px;font-size:13px;color:#374151;">
        <strong>📌 Bookmark this email</strong> — use the button above anytime to return to your course. No login required.
      </p>

      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        ${replyTo && authorNote ? `Questions? Reply to this email to reach ${esc(authorNote.authorName)}.` : "Questions? Reply to this email — we're here to help."}
      </p>
    `),
  });
}

// ── Plan subscription welcome email (to author) ──────────────────────────────

export async function sendSubscriptionWelcomeEmail({
  to,
  authorName,
  planName,
  billingInterval,
  amountCents,
}: {
  to: string;
  authorName: string;
  planName: string;
  billingInterval: string;
  amountCents: number;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const dashboardUrl   = `https://www.${platformDomain}/admin/dashboard`;
  const firstName      = esc(authorName.split(" ")[0]);
  const dollars        = amountCents > 0 ? `$${(amountCents / 100).toFixed(2)}` : null;
  const period         = billingInterval === "annual" ? "year" : "month";

  return sendMail({
    to,
    subject: `You're now on the ${planName} plan — welcome!`,
    text: [
      `Hi ${firstName},`,
      `Your ${planName} subscription is now active.`,
      dollars ? `You'll be billed ${dollars} per ${period}.` : "",
      `Head to your dashboard to explore everything unlocked: ${dashboardUrl}`,
      `— The AuthorLoft Team`,
    ].filter(Boolean).join("\n\n"),
    html: wrapHtml(`Welcome to ${planName}! 🎉`, `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">
        Your <strong>${esc(planName)}</strong> subscription is now active. Here's what you've unlocked:
      </p>

      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:20px;margin:0 0 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:6px 0;">
              <span style="font-size:13px;color:#166534;">Plan</span><br/>
              <span style="font-size:16px;font-weight:700;color:#14532d;">${esc(planName)}</span>
            </td>
          </tr>
          ${dollars ? `
          <tr>
            <td style="padding:6px 0;border-top:1px solid #bbf7d0;">
              <span style="font-size:13px;color:#166534;">Billing</span><br/>
              <span style="font-size:15px;font-weight:600;color:#14532d;">${dollars} / ${period}</span>
            </td>
          </tr>` : ""}
        </table>
      </div>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${dashboardUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Go to My Dashboard
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Questions? Reply to this email — we're happy to help.
      </p>
    `),
  });
}

// ── Payment failed email (to author) ─────────────────────────────────────────

export async function sendPaymentFailedEmail({
  to,
  authorName,
  amountCents,
  nextRetryDate,
}: {
  to: string;
  authorName: string;
  amountCents: number;
  nextRetryDate: Date | null;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const billingUrl     = `https://www.${platformDomain}/admin/settings`;
  const firstName      = esc(authorName.split(" ")[0]);
  const dollars        = amountCents > 0 ? `$${(amountCents / 100).toFixed(2)}` : "your subscription";
  const retryLine      = nextRetryDate
    ? `We'll automatically retry on <strong>${nextRetryDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</strong>.`
    : "We'll automatically retry the payment shortly.";

  return sendMail({
    to,
    subject: "Action required — payment failed for your AuthorLoft subscription",
    text: [
      `Hi ${firstName},`,
      `We were unable to process your payment of ${dollars} for your AuthorLoft subscription.`,
      `Please update your payment method to keep your account active: ${billingUrl}`,
      `— The AuthorLoft Team`,
    ].join("\n\n"),
    html: wrapHtml("Payment failed — action required", `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">
        We were unable to process your payment of <strong>${dollars}</strong> for your AuthorLoft subscription.
      </p>

      <div style="background:#fef2f2;border:1px solid #fca5a5;border-radius:10px;padding:20px;margin:0 0 24px;">
        <p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#991b1b;">What happens next</p>
        <p style="margin:0 0 8px;font-size:13px;color:#7f1d1d;">${retryLine}</p>
        <p style="margin:0;font-size:13px;color:#7f1d1d;">
          If payment continues to fail, your account will be downgraded to the Free plan.
        </p>
      </div>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${billingUrl}"
               style="display:inline-block;background:#dc2626;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Update Payment Method
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Questions? Reply to this email — we're here to help.
      </p>
    `),
  });
}

// ── Renewal reminder email (to author) ──────────────────────────────────────

export async function sendRenewalReminderEmail({
  to,
  authorName,
  renewalDate,
  amountCents,
}: {
  to: string;
  authorName: string;
  renewalDate: Date;
  amountCents: number;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const billingUrl     = `https://www.${platformDomain}/admin/settings`;
  const firstName      = esc(authorName.split(" ")[0]);
  const dateStr        = renewalDate.toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });
  const dollars = amountCents > 0 ? `$${(amountCents / 100).toFixed(2)}` : null;
  const amountLine = dollars ? `Your plan will renew for <strong>${dollars}</strong>.` : "Your plan will renew automatically.";

  return sendMail({
    to,
    subject: `Your AuthorLoft subscription renews on ${dateStr}`,
    text: [
      `Hi ${firstName},`,
      `Just a heads-up — your AuthorLoft subscription renews on ${dateStr}.`,
      dollars ? `Amount: ${dollars}` : "",
      `No action is needed if you'd like to continue. To update your billing details or cancel, visit: ${billingUrl}`,
      `— The AuthorLoft Team`,
    ].filter(Boolean).join("\n\n"),
    html: wrapHtml("Your subscription is renewing soon", `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">
        Just a friendly heads-up — your AuthorLoft subscription is coming up for renewal.
      </p>

      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:20px;margin:0 0 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:6px 0;">
              <span style="font-size:13px;color:#92400e;">Renewal date</span><br/>
              <span style="font-size:16px;font-weight:700;color:#78350f;">${dateStr}</span>
            </td>
          </tr>
          ${dollars ? `
          <tr>
            <td style="padding:6px 0;border-top:1px solid #fde68a;">
              <span style="font-size:13px;color:#92400e;">Amount</span><br/>
              <span style="font-size:16px;font-weight:700;color:#78350f;">${dollars}</span>
            </td>
          </tr>` : ""}
        </table>
      </div>

      <p style="margin:0 0 24px;font-size:14px;color:#374151;">
        ${amountLine} No action is needed if you'd like to continue — your site and books will keep running without interruption.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${billingUrl}"
               style="display:inline-block;background:#d97706;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Manage Billing
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Questions? Reply to this email — we're happy to help.
      </p>
    `),
  });
}

// ── Onboarding reminder copy — branches by what the author signed up to create
// (Author.creatorType) so a Course/Music signup doesn't get nagged about "books". ──

function onboardingReminderCopy(creatorType: string | null | undefined) {
  if (creatorType === "course") {
    return { noun: "course", ctaLabel: "Add My First Course", listHref: "/admin/courses", newHref: "/admin/courses/new" };
  }
  if (creatorType === "music") {
    return { noun: "music list", ctaLabel: "Add My First Music List", listHref: "/admin/music", newHref: "/admin/music/new" };
  }
  return { noun: "book", ctaLabel: "Add My First Book", listHref: "/admin/books", newHref: "/admin/books/new" };
}

// ── Onboarding reminder email (to author) ────────────────────────────────────

export async function sendOnboardingReminderEmail(to: string, name: string, slug: string, creatorType?: string | null) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const { noun, ctaLabel, listHref } = onboardingReminderCopy(creatorType);
  const dashboardUrl   = `${baseUrl()}${listHref}`;
  const publicSiteUrl  = `https://${slug}.${platformDomain}`;
  const firstName      = esc(name.split(" ")[0]);

  return sendMail({
    to,
    subject: `Your AuthorLoft site is waiting — add your first ${noun}`,
    text: [
      `Hi ${firstName},`,
      `You signed up for AuthorLoft a week ago but haven't added any ${noun}s yet.`,
      `Your site is live at ${publicSiteUrl} — it just needs a ${noun} to really shine.`,
      `Add your first ${noun} here: ${dashboardUrl}`,
      `Your account stays open, so you can come back to it any time. If you'd rather close it, reply to this email and we'll remove it.`,
      `— The AuthorLoft Team`,
    ].join("\n\n"),
    html: wrapHtml(`Your site is waiting for its first ${noun}`, `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">
        You signed up for AuthorLoft a week ago — great to have you! Your site is live,
        but it's still waiting for its first ${noun}.
      </p>
      <p style="margin:0 0 24px;font-size:14px;color:#374151;">
        Adding a ${noun} takes just a few minutes and brings your site to life for your audience.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 24px;">
            <a href="${dashboardUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              ${ctaLabel}
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0 0 8px;font-size:13px;color:#6b7280;text-align:center;">
        Your site: <a href="${publicSiteUrl}" style="color:#1d4ed8;">${publicSiteUrl}</a>
      </p>
      <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">
        Your account stays open, so you can come back to it any time. If you&rsquo;d rather close it, reply to this email and we&rsquo;ll remove it.
      </p>
    `),
  });
}

// ── Onboarding early reminder email — day 3 (to author) ──────────────────────

export async function sendOnboardingEarlyReminderEmail(to: string, name: string, slug: string, creatorType?: string | null) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const { noun, ctaLabel, newHref } = onboardingReminderCopy(creatorType);
  const dashboardUrl   = `${baseUrl()}${newHref}`;
  const publicSiteUrl  = `https://${slug}.${platformDomain}`;
  const firstName      = esc(name.split(" ")[0]);

  return sendMail({
    to,
    subject: `${firstName}, your author site is live — add your first ${noun}`,
    text: [
      `Hi ${firstName},`,
      `Your AuthorLoft site went live 3 days ago at ${publicSiteUrl}.`,
      `The only thing missing is a ${noun} — once you add one, your audience can find you and your site really comes together.`,
      `It only takes a few minutes: ${dashboardUrl}`,
      `— The AuthorLoft Team`,
    ].join("\n\n"),
    html: wrapHtml(`Your site is live — add your first ${noun}`, `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">
        Your AuthorLoft site went live 3 days ago at
        <a href="${publicSiteUrl}" style="color:#1d4ed8;">${publicSiteUrl}</a> —
        exciting stuff!
      </p>
      <p style="margin:0 0 24px;font-size:14px;color:#374151;">
        The only thing missing is a ${noun}. Once you add one, your audience can discover you
        and your site really comes to life. It only takes a few minutes.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 28px;">
            <a href="${dashboardUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              ${ctaLabel}
            </a>
          </td>
        </tr>
      </table>

      <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">
        Questions? Just reply to this email — we're happy to help.
      </p>
    `),
  });
}

// ── Below-minimum pricing alert (to author) ──────────────────────────────────

export async function sendBelowMinimumPricingAlert({
  to,
  authorName,
  bookTitle,
  itemLabel,
  originalPriceCents,
  chargedCents,
  orderId,
}: {
  to: string;
  authorName: string;
  bookTitle: string;
  itemLabel: string;
  originalPriceCents: number;
  chargedCents: number;
  orderId: string;
}) {
  const originalPrice = (originalPriceCents / 100).toFixed(2);
  const chargedPrice = (chargedCents / 100).toFixed(2);
  const settingsUrl = "https://www.authorloft.com/admin/books";

  return sendMail({
    to,
    subject: `⚠️  Pricing Alert — ${bookTitle} charged at minimum`,
    text: [
      `Hi ${authorName},`,
      `A sale just completed for "${bookTitle}" (${itemLabel}), but we wanted to alert you to a pricing issue:`,
      `Original Price: $${originalPrice}`,
      `Stripe Minimum: $0.50`,
      `Amount Charged: $${chargedPrice}`,
      `This happened because Stripe requires a $0.50 minimum per transaction. We recommend setting your book prices to $0.50 or higher to avoid this in the future.`,
      `Review your pricing: ${settingsUrl}`,
    ].join("\n\n"),
    html: wrapHtml("Pricing Alert ⚠️", `
      <p style="margin:0 0 16px;">Hi ${esc(authorName)},</p>
      <p style="margin:0 0 24px;">A sale just completed for <strong>"${esc(bookTitle)}"</strong>, but we wanted to alert you to a pricing issue.</p>

      <div style="background:#fef3c7;border:1px solid #fcd34d;border-radius:10px;padding:20px;margin:0 0 24px;">
        <p style="margin:0 0 12px;font-weight:600;color:#92400e;">Stripe Minimum Charge</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:6px 0;">
              <span style="font-size:13px;color:#78350f;">Your Price</span><br/>
              <span style="font-size:15px;font-weight:600;color:#111827;">$${originalPrice}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #fde68a;">
              <span style="font-size:13px;color:#78350f;">Stripe Minimum</span><br/>
              <span style="font-size:15px;font-weight:600;color:#111827;">$0.50</span>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;border-top:1px solid #fde68a;">
              <span style="font-size:13px;color:#78350f;">Amount Charged</span><br/>
              <span style="font-size:18px;font-weight:700;color:#d97706;">$${chargedPrice}</span>
            </td>
          </tr>
        </table>
      </div>

      <p style="margin:0 0 16px;color:#374151;">Stripe requires a <strong>$0.50 minimum</strong> per transaction. We recommend setting your book prices to <strong>$0.50 or higher</strong> to avoid this in the future.</p>

      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${settingsUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Update Pricing
            </a>
          </td>
        </tr>
      </table>
    `),
  });
}

// Shared by the trial warning / ended emails: the personal "what changes" list
// (src/lib/move-to-free.ts) and the link to the full page.
function trialChangesBlock(changes: string[] | undefined, heading: string) {
  if (!changes?.length) return { text: [] as string[], html: "" };
  return {
    text: [`${heading}:`, ...changes.map((c) => `- ${c}`)],
    html: `
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:16px 20px;margin:0 0 20px;">
        <p style="margin:0 0 8px;font-size:14px;color:#374151;"><strong>${esc(heading)}</strong></p>
        <ul style="margin:0;padding-left:18px;font-size:14px;color:#374151;line-height:1.5;">
          ${changes.map((c) => `<li style="margin:0 0 6px;">${esc(c)}</li>`).join("")}
        </ul>
      </div>`,
  };
}

// ── Trial expiry warning email (7 days before) ───────────────────────────────

export async function sendTrialExpiryWarningEmail({
  to,
  authorName,
  planName,
  expiryDate,
  daysRemaining,
  offerName,
  changes,
}: {
  to: string;
  authorName: string;
  planName: string;
  expiryDate: Date;
  daysRemaining: number;
  /** Set for the Standard-start promotion (e.g. "Christmas Special"). */
  offerName?: string | null;
  /** Personal list from describeMoveToFree(); empty = nothing changes beyond the plan name. */
  changes?: string[];
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const billingUrl     = `https://www.${platformDomain}/admin/settings`;
  const changesUrl     = `https://www.${platformDomain}/admin/plan-change`;
  const firstName      = esc(authorName.split(" ")[0]);
  const dateStr        = expiryDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" });
  const dayWord        = daysRemaining === 1 ? "day" : "days";
  const what           = offerName ? `${offerName} — your free ${planName} plan` : `complimentary ${planName} trial`;
  const block          = trialChangesBlock(changes, `What changes for your site on ${dateStr}`);
  const nothing        = changes && changes.length === 0
    ? `Good news: nothing on your site needs to change — you're within the Free plan's limits.`
    : null;

  return sendMail({
    to,
    subject: offerName
      ? `${offerName}: your free ${planName} plan ends in ${daysRemaining} ${dayWord}`
      : `Your ${planName} trial ends in ${daysRemaining} ${dayWord}`,
    text: [
      `Hi ${firstName},`,
      `A heads-up: your ${what} on AuthorLoft ends in ${daysRemaining} ${dayWord}, on ${dateStr}. After that your account moves to the Free plan automatically. You won't be charged, and nothing you've made is deleted.`,
      ...block.text,
      ...(nothing ? [nothing] : []),
      `See the details: ${changesUrl}`,
      `To keep ${planName}, subscribe before ${dateStr}: ${billingUrl}`,
      `— The AuthorLoft Team`,
    ].join("\n\n"),
    html: wrapHtml(`Your ${planName} plan ends on ${dateStr}`, `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">
        A heads-up: your <strong>${esc(what)}</strong> ends in <strong>${daysRemaining} ${dayWord}</strong>, on <strong>${dateStr}</strong>.
        After that your account moves to the <strong>Free plan</strong> automatically.
        You won't be charged, and nothing you've made is deleted.
      </p>
      ${block.html}
      ${nothing ? `<p style="margin:0 0 20px;font-size:14px;color:#374151;">${esc(nothing)}</p>` : ""}
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 12px;">
            <a href="${billingUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Keep ${esc(planName)}
            </a>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:0 0 24px;">
            <a href="${changesUrl}" style="font-size:13px;color:#1d4ed8;">See exactly what changes</a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Questions? Reply to this email — we're happy to help.
      </p>
    `),
  });
}

// ── Plan downgrade grace-period emails ───────────────────────────────────────
// Sent by src/lib/plan-downgrade.ts when a cancellation/downgrade leaves more
// published content (or a custom domain) than the new plan allows.

export async function sendPlanGraceEmail({
  to,
  authorName,
  stage,
  planName,
  graceEndsAt,
  over,
  customDomain,
}: {
  to: string;
  authorName: string;
  stage: "started" | "reminder" | "final" | "applied";
  planName: string;
  graceEndsAt: Date;
  over: { singular: string; plural: string; count: number; limit: number }[];
  customDomain: string | null;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const plansUrl       = `https://www.${platformDomain}/admin/settings`;
  const dashboardUrl   = `https://www.${platformDomain}/admin/dashboard`;
  const firstName      = esc(authorName.split(" ")[0]);
  const endDate        = graceEndsAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  const daysLeft       = Math.max(0, Math.ceil((graceEndsAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));

  const noun = (n: number, o: { singular: string; plural: string }) => (n === 1 ? o.singular : o.plural);
  const overLines = over.map((o) => `${o.count} ${noun(o.count, o)} published (your ${planName} plan includes ${o.limit})`);
  const domainLine = customDomain
    ? `Your custom domain ${customDomain} is not included in the ${planName} plan. After ${endDate} it will stop serving your site and visitors will be sent to your AuthorLoft address instead.`
    : null;

  const subjects: Record<typeof stage, string> = {
    started:  `Your AuthorLoft plan changed — action needed by ${endDate}`,
    reminder: `${daysLeft} days left to keep all your AuthorLoft content live`,
    final:    `Final reminder: ${daysLeft} days until we hide content beyond your plan`,
    applied:  `We've hidden content beyond your ${planName} plan (nothing was deleted)`,
  };
  const intros: Record<typeof stage, string> = {
    started:  `Your account is now on the ${planName} plan, and you currently have more published than it includes. Nothing has been removed. You have until ${endDate} to upgrade or choose what to keep live.`,
    reminder: `A reminder that your account is on the ${planName} plan and has more published than it includes. You have ${daysLeft} days (until ${endDate}) before the extra items are hidden.`,
    final:    `This is a final reminder. On ${endDate} we will automatically hide the items beyond your ${planName} plan. Nothing will be deleted.`,
    applied:  `Your grace period ended on ${endDate}, so we have hidden the items beyond your ${planName} plan from your public site. Nothing was deleted — it is all still in your dashboard.`,
  };
  const outro = stage === "applied"
    ? `Upgrade at any time and the hidden items are restored automatically, up to your new plan's limits.`
    : `To keep everything live, upgrade your plan. To choose what stays, unpublish or delete the items you don't want live, and we'll keep the rest. Otherwise we will keep the first ones in your list order (newest for blog posts) and hide the rest — nothing is deleted, and upgrading restores them.`;

  const text = [
    `Hi ${firstName},`,
    intros[stage],
    ...(overLines.length ? [`Over your plan: ${overLines.join("; ")}.`] : []),
    ...(domainLine ? [domainLine] : []),
    outro,
    `Manage your plan: ${plansUrl}`,
    `— The AuthorLoft Team`,
  ].join("\n\n");

  return sendMail({
    to,
    subject: subjects[stage],
    text,
    html: wrapHtml(subjects[stage], `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">${esc(intros[stage])}</p>
      ${overLines.length ? `
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:16px 20px;margin:0 0 16px;">
        <p style="margin:0 0 8px;font-size:14px;color:#374151;"><strong>Over your plan</strong></p>
        <ul style="margin:0;padding-left:18px;font-size:14px;color:#374151;">
          ${overLines.map((l) => `<li>${esc(l)}</li>`).join("")}
        </ul>
      </div>` : ""}
      ${domainLine ? `<p style="margin:0 0 16px;font-size:14px;color:#374151;">${esc(domainLine)}</p>` : ""}
      <p style="margin:0 0 24px;font-size:14px;color:#374151;">${esc(outro)}</p>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 12px;">
            <a href="${plansUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              View Plans &amp; Upgrade
            </a>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:0 0 24px;">
            <a href="${dashboardUrl}" style="font-size:13px;color:#1d4ed8;">Go to my dashboard</a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Questions? Reply to this email — we're here to help.
      </p>
    `),
  });
}

// ── Trial ended email ─────────────────────────────────────────────────────────

export async function sendTrialEndedEmail({
  to,
  authorName,
  planName,
  offerName,
  changes,
}: {
  to: string;
  authorName: string;
  planName: string;
  /** Set for the Standard-start promotion (e.g. "Christmas Special"). */
  offerName?: string | null;
  /** Personal list from describeMoveToFree(), worked out just before the move. */
  changes?: string[];
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const billingUrl     = `https://www.${platformDomain}/admin/settings`;
  const firstName      = esc(authorName.split(" ")[0]);
  const what           = offerName ? `${offerName} — your free ${planName} plan —` : `complimentary ${planName} trial`;
  const block          = trialChangesBlock(changes, "What this means for your site");
  const generic        = changes
    ? null
    : `Features that aren't part of the Free plan are paused until you upgrade.`;

  return sendMail({
    to,
    subject: offerName ? `${offerName}: you're now on the Free plan` : `Your ${planName} trial has ended`,
    text: [
      `Hi ${firstName},`,
      `Your ${what} on AuthorLoft has ended, and your account is now on the Free plan. You haven't been charged.`,
      `All your books, posts and other content are safe — nothing has been deleted.`,
      ...block.text,
      ...(generic ? [generic] : []),
      `Upgrade any time to switch it all back: ${billingUrl}`,
      `— The AuthorLoft Team`,
    ].join("\n\n"),
    html: wrapHtml(offerName ? `You're now on the Free plan` : `Your ${planName} trial has ended`, `
      <p style="margin:0 0 16px;">Hi ${firstName},</p>
      <p style="margin:0 0 16px;">
        Your <strong>${esc(what)}</strong> on AuthorLoft has ended, and your account is now on the <strong>Free plan</strong>.
        You haven't been charged.
      </p>
      <p style="margin:0 0 16px;font-size:14px;color:#374151;">
        <strong>All your books, posts and other content are safe</strong> — nothing has been deleted.
      </p>
      ${block.html}
      ${generic ? `<p style="margin:0 0 20px;font-size:14px;color:#374151;">${esc(generic)}</p>` : ""}
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${billingUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Upgrade to ${esc(planName)}
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Questions? Reply to this email — we're here to help.
      </p>
    `),
  });
}

// ── Core sendMail ────────────────────────────────────────────────────────────

/**
 * Send an email via Resend. Returns true on success, false if not configured
 * or send fails (errors are logged but not thrown so callers continue).
 */
export async function sendMail(opts: MailOptions): Promise<boolean> {
  if (!isSmtpConfigured()) {
    console.warn("[mailer] RESEND_API_KEY not set — email not sent to:", opts.to);
    return false;
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: opts.from ?? FROM_ADDRESS,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
      replyTo: opts.replyTo,
    });

    if (error) {
      console.error("[mailer] Resend error:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[mailer] Failed to send email:", err);
    return false;
  }
}

// ── Platform broadcast email ──────────────────────────────────────────────────

export function buildPlatformBroadcastEmail(opts: {
  firstName: string;
  subject: string;
  body: string; // HTML from the admin rich text editor
  unsubscribeUrl?: string;
}): { html: string; text: string } {
  // Sanitized and embedded directly (same pattern as author newsletters) —
  // Tiptap already outputs email-safe markup (inline styles for color/
  // highlight/alignment, semantic tags for bold/italic/lists), so no extra
  // per-element styling is needed beyond what wrapHtml's card already sets.
  const safeBody = sanitize(opts.body);

  // Personal 1:1 sends omit the "announcements" unsubscribe footer — it reads
  // as an automated blast rather than a direct note when there's no list to leave.
  const html = wrapHtml(opts.subject, `
    <div class="rich-content">${safeBody}</div>
    ${opts.unsubscribeUrl ? `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;">
      <tr>
        <td align="center" style="padding:8px 0 24px;">
          <a href="${opts.unsubscribeUrl}"
             style="font-size:12px;color:#9ca3af;text-decoration:underline;">
            Unsubscribe from AuthorLoft announcements
          </a>
        </td>
      </tr>
    </table>` : ""}
  `);

  const text = htmlToText(opts.body) + (opts.unsubscribeUrl ? `\n\n---\nUnsubscribe: ${opts.unsubscribeUrl}` : "");

  return { html, text };
}

// ── Pre-order launch notification (to reader who signed up) ──────────────────

export async function sendPreOrderLaunchEmail({
  to,
  readerName,
  bookTitle,
  authorName,
  bookUrl,
  coverImageUrl,
}: {
  to: string;
  readerName?: string | null;
  bookTitle: string;
  authorName: string;
  bookUrl: string;
  coverImageUrl?: string | null;
}) {
  const greeting = readerName ? `Hi ${esc(readerName)},` : "Hi there,";

  return sendMail({
    to,
    subject: `It's here! "${bookTitle}" is now available`,
    text: [
      greeting,
      `Great news — "${bookTitle}" by ${authorName} is now available!`,
      ``,
      `You signed up to be notified when this book launched, and the wait is over.`,
      ``,
      `Get it here: ${bookUrl}`,
      ``,
      `— ${authorName}`,
    ].join("\n"),
    html: wrapHtml("It's available now!", `
      <p style="margin:0 0 16px;">${greeting}</p>
      <p style="margin:0 0 20px;">
        Great news — <strong>${esc(bookTitle)}</strong> by ${esc(authorName)} is now available!
        You signed up to be notified when this book launched, and the wait is over.
      </p>
      ${coverImageUrl ? `
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="padding-bottom:20px;">
          <img src="${coverImageUrl}" alt="${esc(bookTitle)}" style="max-width:160px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.15);" />
        </td></tr>
      </table>` : ""}
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${bookUrl}"
               style="display:inline-block;background:#7c3aed;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Get the Book
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        You're receiving this because you signed up for launch notifications on ${esc(bookTitle)}.
      </p>
    `),
  });
}

// ── Gated resource download delivery (to the lead) ───────────────────────────

export async function sendResourceDownloadEmail({
  to,
  title,
  fileUrl,
  coverImageUrl,
}: {
  to: string;
  title: string;
  fileUrl: string;
  coverImageUrl?: string | null;
}) {
  const resourcesUrl = `${baseUrl()}/resources`;

  return sendMail({
    to,
    from: BROADCAST_FROM_ADDRESS,
    subject: `Your download: ${title}`,
    text: [
      `Hi there,`,
      `Thanks for downloading "${title}" from AuthorLoft.`,
      `Here's your copy — keep this email so you can grab it again anytime:`,
      fileUrl,
      `Browse more free resources: ${resourcesUrl}`,
      `— The AuthorLoft Team`,
    ].join("\n\n"),
    html: wrapHtml("Your download is ready", `
      <p style="margin:0 0 16px;">Hi there,</p>
      <p style="margin:0 0 20px;">
        Thanks for downloading <strong>${esc(title)}</strong> from AuthorLoft.
        Here's your copy — keep this email so you can grab it again anytime.
      </p>
      ${coverImageUrl ? `
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="padding-bottom:20px;">
          <img src="${coverImageUrl}" alt="${esc(title)}" style="max-width:200px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.12);" />
        </td></tr>
      </table>` : ""}
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${fileUrl}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Download ${esc(title)}
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 4px;font-size:13px;color:#6b7280;">If the button doesn't work, paste this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${fileUrl}" style="color:#2563eb;">${fileUrl}</a></p>
      <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
        Looking for more? <a href="${resourcesUrl}" style="color:#6b7280;">Browse all free resources</a>.
      </p>
    `),
  });
}

// ── Reader Magnet download delivery ──────────────────────────────────────────

export async function sendReaderMagnetEmail({
  to,
  authorName,
  bookTitle,
  coverImageUrl,
  downloadUrl,
  downloadExpiry,
}: {
  to: string;
  authorName: string;
  bookTitle: string;
  coverImageUrl?: string | null;
  downloadUrl: string;
  downloadExpiry: Date;
}) {
  const expiryStr = downloadExpiry.toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return sendMail({
    to,
    from: BROADCAST_FROM_ADDRESS,
    subject: `Your free copy of "${bookTitle}" is ready`,
    text: [
      `Hi there,`,
      `Thanks for signing up! Here's your free copy of "${bookTitle}" by ${authorName}.`,
      `Download link: ${downloadUrl}`,
      `This link expires on ${expiryStr} and can be used up to 3 times.`,
      `— ${authorName}`,
    ].join("\n\n"),
    html: wrapHtml(`Your free copy of "${bookTitle}"`, `
      <p style="margin:0 0 16px;">Hi there,</p>
      <p style="margin:0 0 20px;">
        Thanks for signing up! Here&rsquo;s your free copy of
        <strong>${esc(bookTitle)}</strong> by ${esc(authorName)}.
      </p>
      ${coverImageUrl ? `
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="padding-bottom:20px;">
          <img src="${coverImageUrl}" alt="${esc(bookTitle)}" style="max-width:160px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.15);" />
        </td></tr>
      </table>` : ""}
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:4px 0 24px;">
            <a href="${downloadUrl}"
               style="display:inline-block;background:#059669;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
              Download Your Free Copy
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 4px;font-size:13px;color:#6b7280;">If the button doesn&rsquo;t work, paste this link into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${downloadUrl}" style="color:#2563eb;">${downloadUrl}</a></p>
      <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">
        Link expires ${esc(expiryStr)} &middot; up to 3 downloads
      </p>
    `),
  });
}

// ── News issue email (to a platform News subscriber) ─────────────────────────

export function buildPlatformUnsubscribeLink(token: string): string {
  return `${baseUrl()}/api/newsletter/unsubscribe/platform?token=${token}`;
}

export function buildNewsIssueMailPayload(opts: {
  to: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl?: string | null;
  unsubscribeToken: string;
}) {
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com";
  const postUrl       = `https://www.${platformDomain}/news/${opts.slug}`;
  const unsubscribeUrl = buildPlatformUnsubscribeLink(opts.unsubscribeToken);
  const blurb = opts.excerpt?.trim() || "Read the latest from AuthorLoft News.";

  const html = wrapHtml(opts.title, `
    ${opts.coverImageUrl ? `
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center" style="padding-bottom:20px;">
        <img src="${opts.coverImageUrl}" alt="${esc(opts.title)}" style="max-width:100%;border-radius:8px;" />
      </td></tr>
    </table>` : ""}
    <p style="margin:0 0 20px;font-size:15px;color:#374151;line-height:1.7;">${esc(blurb)}</p>
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding:4px 0 24px;">
          <a href="${postUrl}"
             style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:14px;font-weight:600;padding:12px 28px;border-radius:8px;text-decoration:none;">
            Read it on AuthorLoft
          </a>
        </td>
      </tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
      <tr>
        <td align="center" style="padding:8px 0 0;">
          <a href="${unsubscribeUrl}" style="font-size:12px;color:#9ca3af;text-decoration:underline;">
            Unsubscribe from AuthorLoft News
          </a>
        </td>
      </tr>
    </table>
  `);

  const text = [
    opts.title,
    "",
    blurb,
    "",
    `Read it: ${postUrl}`,
    "",
    `---`,
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join("\n");

  return {
    from:    BROADCAST_FROM_ADDRESS,
    to:      opts.to,
    subject: opts.title,
    html,
    text,
  };
}

export function buildBroadcastMailPayload(opts: {
  to: string;
  firstName: string;
  subject: string;
  body: string;
  unsubscribeToken?: string; // omit for personal 1:1 sends — no unsubscribe footer
  replyTo?: string;
}) {
  const unsubscribeUrl = opts.unsubscribeToken ? buildUnsubscribeLink(opts.unsubscribeToken) : undefined;
  // Case/whitespace-tolerant — {{firstName}}, {{FirstName}}, {{ FIRSTNAME }} all resolve
  const firstNameToken  = /\{\{\s*firstname\s*\}\}/gi;
  const resolvedSubject = opts.subject.replace(firstNameToken, opts.firstName);
  const resolvedBody    = opts.body.replace(firstNameToken, opts.firstName);
  const { html, text } = buildPlatformBroadcastEmail({
    firstName:      opts.firstName,
    subject:        resolvedSubject,
    body:           resolvedBody,
    unsubscribeUrl,
  });
  return {
    from:    BROADCAST_FROM_ADDRESS,
    to:      opts.to,
    subject: resolvedSubject,
    html,
    text,
    ...(opts.replyTo ? { replyTo: opts.replyTo } : {}),
  };
}

// ── Shipped notice (to buyer) ────────────────────────────────────────────────

export async function sendOrderShippedEmail({
  to,
  customerName,
  authorName,
  itemTitles,
  carrier,
  trackingNumber,
  orderId,
}: {
  to: string;
  customerName?: string | null;
  authorName: string;
  itemTitles: string[];
  carrier?: string | null;
  trackingNumber?: string | null;
  orderId: string;
}) {
  const greeting = customerName ? `Hi ${esc(customerName)},` : "Hi there,";
  const items = itemTitles.length ? itemTitles : ["your order"];
  const tracking = [carrier, trackingNumber].filter(Boolean).join(" ");
  const shortId = orderId.slice(-8).toUpperCase();

  return sendMail({
    to,
    subject: `Your order #${shortId} has shipped`,
    text: [
      customerName ? `Hi ${customerName},` : "Hi there,",
      `${authorName} has shipped your order: ${items.join(", ")}.`,
      tracking ? `Tracking: ${tracking}` : "",
      `Order #${orderId}`,
      `Questions about your order? Reply to this email or contact ${authorName} directly.`,
    ].filter(Boolean).join("\n\n"),
    html: wrapHtml("Your order has shipped", `
      <p style="margin:0 0 16px;">${greeting}</p>
      <p style="margin:0 0 16px;">${esc(authorName)} has shipped your order:</p>
      <ul style="margin:0 0 16px;padding-left:20px;">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      ${tracking ? `<p style="margin:0 0 16px;"><strong>Tracking:</strong> ${esc(tracking)}</p>` : ""}
      <p style="margin:0;font-size:13px;color:#9ca3af;">Order #${shortId}</p>
    `),
  });
}

// ── Feedback request (author → buyer, sent manually from Admin → Sales) ──────
// A personal one-to-one follow-up about a specific purchase, not a newsletter:
// author-written message (pre-filled, editable), one "Rate …" button per item,
// replies go to the author. No unsubscribe footer, same as other 1:1 author sends.

export interface FeedbackTarget {
  title: string;
  url: string;
}

export async function sendFeedbackRequestEmail({
  to,
  authorName,
  message,
  targets,
  replyTo,
}: {
  to: string;
  authorName: string;
  message: string;            // plain text, written/edited by the author
  targets: FeedbackTarget[];  // where each "Rate …" button goes
  replyTo?: string;
}) {
  // Display name goes in a header: drop anything that could break out of it.
  const safeName = authorName.replace(/["<>,\r\n]/g, "").trim() || "Your author";
  const bodyHtml = esc(message).replace(/\r?\n/g, "<br/>");
  const subject = targets.length === 1
    ? `How are you enjoying ${targets[0].title}?`
    : `How are you enjoying your order from ${safeName}?`;

  const buttons = targets.map((t) => `
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:0 0 12px;">
            <a href="${esc(t.url)}"
               style="display:inline-block;background:#1d4ed8;color:#ffffff;font-size:15px;font-weight:600;padding:14px 32px;border-radius:8px;text-decoration:none;">
              ⭐ Rate ${esc(t.title)}
            </a>
          </td>
        </tr>
      </table>`).join("");

  return sendMail({
    to,
    from: `${safeName} via AuthorLoft <noreply@authorloft.com>`,
    ...(replyTo ? { replyTo } : {}),
    subject,
    text: [
      message,
      ``,
      ...targets.map((t) => `Rate ${t.title}: ${t.url}`),
      ``,
      `You're getting this because you bought from ${safeName}. Just reply to this email to reach them.`,
    ].join("\n"),
    html: wrapHtml(`A note from ${esc(safeName)}`, `
      <p style="margin:0 0 24px;">${bodyHtml}</p>
      ${buttons}
      <p style="margin:12px 0 0;font-size:13px;color:#9ca3af;text-align:center;">
        You're getting this because you bought from ${esc(safeName)}. Just reply to this email to reach them.
      </p>
    `),
  });
}
