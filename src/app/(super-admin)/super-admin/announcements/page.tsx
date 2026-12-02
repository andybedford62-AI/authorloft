import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AnnouncementsPanel } from "@/components/super-admin/announcements-panel";
import { DEFAULT_DURATION_DAYS } from "@/lib/announcements";

export const metadata = { title: "Announcements" };

export default async function SuperAdminAnnouncementsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).isSuperAdmin) redirect("/login");

  const rows = await prisma.announcement.findMany({
    orderBy: { startsAt: "desc" },
    include: { _count: { select: { dismissals: true } } },
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
        <p className="text-sm text-gray-500 mt-1">
          A &quot;What&apos;s new&quot; banner at the top of every author admin page, for the plans you choose, until each author dismisses it.
          One shows at a time (newest start date first). With no end date it stops after {DEFAULT_DURATION_DAYS} days.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <AnnouncementsPanel initialRows={JSON.parse(JSON.stringify(rows))} />
      </div>
    </div>
  );
}
