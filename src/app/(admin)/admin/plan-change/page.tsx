import Link from "next/link";
import { CalendarClock, CheckCircle2, Info } from "lucide-react";
import { prisma } from "@/lib/db";
import { getAdminAuthorId } from "@/lib/admin-auth";
import { GRACE_DAYS, describeMoveToFree, previewMoveToFree } from "@/lib/move-to-free";
import { DAY_MS, offerDisplayName, formatOfferDate } from "@/lib/standard-start";

export const dynamic = "force-dynamic";
export const metadata = { title: "What changes on the Free plan" };

// "What changes" — the author's personal list of what moving to Free would do,
// built from the same rules the downgrade code applies (lib/move-to-free.ts).
export default async function PlanChangePage() {
  const authorId = await getAdminAuthorId();
  const [author, config] = await Promise.all([
    prisma.author.findUnique({
      where: { id: authorId },
      select: {
        trialEndsAt: true, trialStartsAt: true, standardStartUsedAt: true,
        plan: { select: { tier: true, name: true } },
        subscription: { select: { id: true } },
      },
    }),
    prisma.systemConfig.findUnique({ where: { id: "main" }, select: { standardStartName: true, standardStartNameEndsAt: true } }),
  ]);
  if (!author) return null;

  const now = new Date();
  const tier = author.plan?.tier ?? "FREE";
  const paying = !!author.subscription;
  const onTrial = !!author.trialEndsAt && author.trialEndsAt > now;
  const isPromo = onTrial && !!author.trialStartsAt && !!author.standardStartUsedAt
    && author.trialStartsAt.getTime() === author.standardStartUsedAt.getTime();
  const offerName = offerDisplayName(config, now);

  // The move happens at the trial end; anything over the Free limits gets a
  // further GRACE_DAYS before it's unpublished.
  const moveDate = onTrial && author.trialEndsAt ? author.trialEndsAt : now;
  const graceEnds = new Date(moveDate.getTime() + GRACE_DAYS * DAY_MS);
  const preview = tier !== "FREE" ? await previewMoveToFree(authorId) : null;
  const lines = preview ? describeMoveToFree(preview, formatOfferDate(graceEnds)) : [];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">What changes on the Free plan</h1>
        <p className="mt-1 text-sm text-gray-500">Your own list, worked out from what is in your account right now.</p>
      </div>

      {/* Where they stand */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-700 space-y-2">
        <p className="flex items-start gap-2">
          <CalendarClock className="h-4 w-4 mt-0.5 flex-shrink-0 text-gray-400" />
          {tier === "FREE" ? (
            <span>You&apos;re on the Free plan. Nothing below applies to you right now.</span>
          ) : paying && !onTrial ? (
            <span>You&apos;re subscribed to {author.plan?.name}. Nothing changes unless you cancel.</span>
          ) : onTrial && author.trialEndsAt ? (
            <span>
              {isPromo ? `${offerName}: ` : ""}your {author.plan?.name} plan is free until{" "}
              <strong>{formatOfferDate(author.trialEndsAt)}</strong>.
              {paying
                ? " You have a subscription, so you stay on your paid plan after that."
                : " On that date your account moves to the Free plan automatically. You don't need to do anything, and you won't be charged."}
            </span>
          ) : (
            <span>Your plan is {author.plan?.name}. If it moves to Free, this is what changes.</span>
          )}
        </p>
      </div>

      {tier !== "FREE" && !(paying && !onTrial) && (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold text-gray-900">
              What changes{onTrial && author.trialEndsAt && !paying ? ` on ${formatOfferDate(author.trialEndsAt)}` : ""}
            </h2>
            {lines.length ? (
              <ul className="mt-3 space-y-2 text-sm text-gray-700 list-disc pl-5">
                {lines.map((l) => <li key={l}>{l}</li>)}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-gray-700">
                Based on what&apos;s in your account today, nothing on your site needs to change. If you add more before then, come back here to check.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold text-gray-900">What doesn&apos;t change</h2>
            <ul className="mt-3 space-y-2 text-sm text-gray-700">
              {[
                "Nothing is deleted. Your books, courses, music lists and posts stay in your account.",
                `Anything over the Free limits stays published for ${GRACE_DAYS} more days, so you have time to choose. We email you before anything is unpublished.`,
                "If you upgrade later, anything that was unpublished because of the plan comes back.",
                "Your AuthorLoft site address stays the same.",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0 text-green-600" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/settings?tab=billing"
              className="rounded-lg px-4 py-2 text-sm font-semibold"
              style={{ background: "#1e3a8a", color: "#ffffff", borderBottom: "3px solid #e0b44c" }}
            >
              {tier === "STANDARD" ? "Keep Standard — $9.99/month" : `Keep ${author.plan?.name ?? "your plan"}`}
            </Link>
            <Link href="/admin/dashboard" className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Stay on Free
            </Link>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Info className="h-3.5 w-3.5" /> Staying on Free needs no action. It happens automatically.
            </span>
          </div>
        </>
      )}
    </div>
  );
}
