import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSuperAdminId } from "@/lib/super-admin-auth";
import { sendMail, wrapHtml, esc } from "@/lib/mailer";

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "WONT_DO"] as const;
type Status = (typeof STATUSES)[number];

// PATCH /api/super-admin/support-tickets/[id]
// Body: { status?, adminNotes?, reply? } — a non-empty `reply` is saved,
// shown on the author's "My requests" list, and emailed to the author (once per call).
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireSuperAdminId())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    select: {
      id: true, subject: true, status: true,
      author: { select: { name: true, email: true } },
    },
  });
  if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

  const data: Record<string, unknown> = {};

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const status = body.status as Status;
    data.status = status;
    data.resolvedAt = status === "RESOLVED" || status === "WONT_DO" ? new Date() : null;
  }

  if (body.adminNotes !== undefined) {
    data.adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim() || null : null;
  }

  const reply = typeof body.reply === "string" ? body.reply.trim() : "";
  if (reply) {
    if (reply.length > 5000) {
      return NextResponse.json({ error: "Reply too long (max 5000 characters)." }, { status: 400 });
    }
    data.reply = reply;
    data.repliedAt = new Date();
  }

  const updated = await prisma.supportTicket.update({
    where: { id },
    data,
    select: { status: true, reply: true, repliedAt: true, adminNotes: true, resolvedAt: true },
  });

  let emailed = false;
  if (reply) {
    const settings = await prisma.platformSettings
      .findUnique({ where: { id: "singleton" }, select: { contactEmail: true } })
      .catch(() => null);
    const replyTo = settings?.contactEmail || process.env.SUPER_ADMIN_EMAIL || undefined;
    const subject = `Re: ${ticket.subject}`;
    emailed = await sendMail({
      to: ticket.author.email,
      subject,
      replyTo,
      text: `Hi ${ticket.author.name},\n\n${reply}\n\n— The AuthorLoft team\n\nYou can also see this in Help & Support → Contact support.`,
      html: wrapHtml(
        subject,
        `<p>Hi ${esc(ticket.author.name)},</p>
         <p style="white-space:pre-wrap;">${esc(reply)}</p>
         <hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0;" />
         <p style="font-size:13px;color:#6b7280;">— The AuthorLoft team<br />
         You can also see this in Help &amp; Support → Contact support.</p>`
      ),
    });
  }

  return NextResponse.json({
    ok: true,
    emailed,
    ticket: {
      ...updated,
      repliedAt: updated.repliedAt?.toISOString() ?? null,
      resolvedAt: updated.resolvedAt?.toISOString() ?? null,
    },
  });
}
