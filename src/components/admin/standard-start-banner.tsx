import Link from "next/link";
import { daysLeft, formatOfferDate } from "@/lib/standard-start";

// Shown on every admin page while an author is in their Standard-start period
// (e.g. Christmas Special). States the end date and what happens after it in
// plain words — no surprises.
export function StandardStartBanner({ offerName, endsAt }: { offerName: string; endsAt: Date }) {
  const left = daysLeft(endsAt);
  if (left <= 0) return null;
  const soon = left <= 7;
  const dayLabel = left === 1 ? "1 day left" : `${left} days left`;

  return (
    <div
      className="px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
      style={{
        background:   soon ? "#fffbeb" : "#1e3a8a",
        color:        soon ? "#92400e" : "#ffffff",
        borderBottom: soon ? "1px solid #fcd34d" : "3px solid #e0b44c",
      }}
    >
      <span>
        🎁 <strong>{offerName}: Standard is free until {formatOfferDate(endsAt)}</strong> ({dayLabel}).
        {" "}After that your account moves to the Free plan automatically. Nothing is deleted.
      </span>
      <span className="flex flex-shrink-0 items-center gap-2">
        <Link
          href="/admin/plan-change"
          className="text-xs font-semibold px-3 py-1 rounded-md whitespace-nowrap border transition-opacity hover:opacity-80"
          style={{ borderColor: soon ? "#d97706" : "#e0b44c", color: soon ? "#92400e" : "#ffffff" }}
        >
          See what changes
        </Link>
        <Link
          href="/admin/settings?tab=billing"
          className="text-xs font-semibold px-3 py-1 rounded-md whitespace-nowrap transition-opacity hover:opacity-80"
          style={{ background: "#e0b44c", color: "#1e3a8a" }}
        >
          Keep Standard
        </Link>
      </span>
    </div>
  );
}
