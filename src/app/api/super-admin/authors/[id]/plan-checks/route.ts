import { NextResponse } from "next/server";
import { requireSuperAdminId } from "@/lib/super-admin-auth";
import { runTrialExpiry } from "@/lib/trial-expiry";
import { reconcileAuthor } from "@/lib/plan-downgrade";

// POST /api/super-admin/authors/[id]/plan-checks
// Runs the two daily plan jobs for ONE author right now, instead of waiting for
// the nightly crons: trial expiry (warning / move to Free) and the plan-downgrade
// grace period (notice emails / unpublish over-limit content / restore). Only
// does what is already due — it never moves dates. Used for support and for
// end-to-end testing on staging.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!await requireSuperAdminId()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const trial = await runTrialExpiry({ authorId: id });
  const grace = await reconcileAuthor(id);
  return NextResponse.json({ ok: true, trial, grace });
}
