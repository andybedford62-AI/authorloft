import { NextResponse } from "next/server";
import { getAdminAuthorIdForApi, isImpersonating } from "@/lib/admin-auth";
import { startStandardPeriod } from "@/lib/standard-start-server";

// POST /api/admin/standard-start — a Free author opts in to the Standard-start
// promotion (e.g. Christmas Special). Once per account; must be the author's own
// click, so a super admin impersonating them can't start it for them.
export async function POST() {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (await isImpersonating()) {
    return NextResponse.json({ error: "The author has to start this themselves." }, { status: 403 });
  }

  const endsAt = await startStandardPeriod(authorId, "opt_in");
  if (!endsAt) {
    return NextResponse.json(
      { error: "This offer isn't available for your account (it's once per account, for Free plan accounts, while the offer is open)." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true, trialEndsAt: endsAt.toISOString() });
}
