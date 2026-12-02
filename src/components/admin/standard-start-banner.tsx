import Link from "next/link";
import { daysLeft, formatOfferDate } from "@/lib/standard-start";
import { promoPalette } from "@/components/marketing/standard-start-promo";

// Shown on every admin page while an author is in their Standard-start period
// (e.g. Christmas Special). States the end date and what happens after it in
// plain words — no surprises.
export function StandardStartBanner({ offerName, endsAt }: { offerName: string; endsAt: Date }) {
  const left = daysLeft(endsAt);
  if (left <= 0) return null;
  const soon = left <= 7;
  const dayLabel = left === 1 ? "1 day left" : `${left} days left`;
  const p = promoPalette(offerName);

  return (
    <div
      className="px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
      style={{
        background:   soon ? "#fffbeb" : p.bg,
        color:        soon ? "#92400e" : p.ink,
        borderBottom: soon ? "1px solid #fcd34d" : `3px solid ${p.border}`,
      }}
    >
      <span>
        {soon ? "🎁" : p.emoji.lead} <strong>{offerName}: Standard is free until {formatOfferDate(endsAt)}</strong> ({dayLabel}).
        {" "}After that your account moves to the Free plan automatically. Nothing is deleted.
      </span>
      <span className="flex flex-shrink-0 items-center gap-2">
        <Link
          href="/admin/plan-change"
          className="text-xs font-semibold px-3 py-1 rounded-md whitespace-nowrap border transition-opacity hover:opacity-80"
          style={{ borderColor: soon ? "#d97706" : p.border, color: soon ? "#92400e" : p.ink }}
        >
          See what changes
        </Link>
        <Link
          href="/admin/settings?tab=billing"
          className="text-xs font-semibold px-3 py-1 rounded-md whitespace-nowrap transition-opacity hover:opacity-80"
          style={{ background: p.btnBg, color: p.btnInk }}
        >
          Keep Standard
        </Link>
      </span>
    </div>
  );
}
