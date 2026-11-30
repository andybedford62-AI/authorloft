import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SupportTicketsClient } from "@/components/super-admin/support-tickets-client";

export const metadata = { title: "Support Tickets — AuthorLoft Admin" };
export const dynamic = "force-dynamic";

export default async function SupportTicketsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isSuperAdmin) redirect("/login");

  const rows = await prisma.supportTicket.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { author: { select: { name: true, email: true } } },
  });

  const tickets = rows.map((t) => ({
    id: t.id,
    type: t.type,
    status: t.status,
    subject: t.subject,
    message: t.message,
    reply: t.reply,
    adminNotes: t.adminNotes,
    authorName: t.author.name,
    authorEmail: t.author.email,
    createdAt: t.createdAt.toISOString(),
    repliedAt: t.repliedAt?.toISOString() ?? null,
  }));

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Support Tickets</h1>
        <p className="text-sm text-gray-500 mt-1">
          Issues, enhancement ideas and questions sent by authors from Help &amp; Support.
          Replies are emailed to the author and shown in their Help &amp; Support tab.
        </p>
      </div>
      <SupportTicketsClient initialTickets={tickets} />
    </div>
  );
}
