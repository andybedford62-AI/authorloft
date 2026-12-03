import { prisma } from "@/lib/db";
import { getAdminAuthorId } from "@/lib/admin-auth";
import { Headphones } from "lucide-react";
import { ContactSupportForm } from "@/components/admin/contact-support-form";
import { HelpSupportTabs } from "./help-support-tabs";

export const dynamic = "force-dynamic";

// Fixed topics only: the URL picks a preset, it never supplies the text itself.
const TOPIC_PRESETS = {
  setup: { type: "QUESTION", subject: "Help getting set up" },
} as const;

export default async function HelpPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  const preset = topic === "setup" ? TOPIC_PRESETS.setup : null;
  const authorId = await getAdminAuthorId();

  const [author, supportEmails, tickets] = await Promise.all([
    prisma.author.findUnique({
      where: { id: authorId },
      select: { name: true, email: true },
    }),
    prisma.supportEmail.findMany({
      where: { isActive: true },
      select: { id: true, label: true, email: true, description: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.supportTicket.findMany({
      where: { authorId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, type: true, status: true, subject: true, reply: true, repliedAt: true, createdAt: true },
    }),
  ]);

  const TYPE_LABEL = { ISSUE: "Issue", ENHANCEMENT: "Idea", QUESTION: "Question" } as const;
  const STATUS_LABEL = { OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved", WONT_DO: "Won't do" } as const;

  const contact = supportEmails.length === 0 ? (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center text-gray-500 max-w-2xl">
      <Headphones className="h-8 w-8 text-gray-300 mx-auto mb-3" />
      <p className="font-medium">Support contact not yet configured.</p>
      <p className="text-sm mt-1">Please check back soon or browse the Help centre tab.</p>
    </div>
  ) : (
    <div className="max-w-2xl">
      <p className="text-sm text-gray-500 mb-4">
        Send a message to the AuthorLoft team. We typically respond within one business day.
      </p>
      <ContactSupportForm
        authorName={author?.name ?? ""}
        authorEmail={author?.email ?? ""}
        supportEmails={supportEmails}
        initialType={preset?.type}
        initialSubject={preset?.subject}
      />

      {tickets.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">My requests</h2>
          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.id} className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                    {TYPE_LABEL[t.type]}
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                    {STATUS_LABEL[t.status]}
                  </span>
                  <span className="text-xs text-gray-400">{t.createdAt.toLocaleDateString("en-US")}</span>
                </div>
                <p className="font-medium text-gray-900">{t.subject}</p>
                {t.reply && (
                  <div className="mt-3 bg-green-50 border border-green-100 rounded-lg px-3 py-2 text-sm text-gray-700 whitespace-pre-wrap">
                    <p className="text-xs text-gray-400 mb-1">
                      Reply from AuthorLoft{t.repliedAt ? ` · ${t.repliedAt.toLocaleDateString("en-US")}` : ""}
                    </p>
                    {t.reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return <HelpSupportTabs contact={contact} />;
}
