// Standard-start promotion (e.g. Christmas Special) — the loud version for
// marketing pages, sign-up and pricing. Plain component (no server imports, no
// hooks) so client and server pages can both use it.
//
// Every version states the same three facts: N days of Standard, then Free
// automatically, nothing deleted. Holiday styling applies when the offer's name
// is a holiday one; any other name gets the site's navy and gold.

import Link from "next/link";

export function isHolidayOffer(name: string): boolean {
  return /christmas|holiday|xmas|festive|new year/i.test(name);
}

export function promoPalette(name: string) {
  return isHolidayOffer(name)
    ? {
        bg: "linear-gradient(135deg, #b91c1c 0%, #7f1d1d 100%)",
        border: "#f2c14e",
        ink: "#ffffff",
        mute: "#fde7e7",
        accent: "#f2c14e",
        btnBg: "#f2c14e",
        btnInk: "#7f1d1d",
        // Candy-cane stripe along the top edge.
        stripe: "repeating-linear-gradient(135deg, #ffffff 0 10px, #dc2626 10px 20px, #166534 20px 30px)",
        emoji: { lead: "🎄", trail: "🎁" },
      }
    : {
        bg: "linear-gradient(135deg, #1e3a8a 0%, #172554 100%)",
        border: "#e0b44c",
        ink: "#ffffff",
        mute: "#dbe4ff",
        accent: "#e0b44c",
        btnBg: "#e0b44c",
        btnInk: "#1e3a8a",
        stripe: "#e0b44c",
        emoji: { lead: "🎁", trail: "" },
      };
}

type PromoProps = {
  name: string;
  days: number;
  /** "January 6, 2027" — last day to sign up, or null. */
  offerEndsLabel: string | null;
  /** On sign-up: the date this account's Standard period would end. */
  untilLabel?: string | null;
  /** Hide the button (e.g. on the sign-up page itself). */
  hideCta?: boolean;
  className?: string;
};

/** The big card: homepage, pricing, sign-up. */
export function StandardStartPromoCard({ name, days, offerEndsLabel, untilLabel, hideCta, className }: PromoProps) {
  const p = promoPalette(name);
  return (
    <div
      className={`relative overflow-hidden rounded-2xl text-left ${className ?? ""}`}
      style={{
        background: p.bg,
        border: `2px solid ${p.border}`,
        color: p.ink,
        boxShadow: "0 18px 40px -12px rgba(127, 29, 29, 0.55), 0 0 0 4px rgba(242, 193, 78, 0.18)",
      }}
    >
      <div aria-hidden style={{ height: 8, background: p.stripe }} />
      <div className="px-6 py-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em]" style={{ color: p.accent }}>
            {p.emoji.lead} {name} {p.emoji.trail}
          </p>
          <p className="mt-1 text-2xl sm:text-3xl font-extrabold leading-tight">
            {days} days of Standard, <span style={{ color: p.accent }}>free</span>
          </p>
          <p className="mt-2 text-sm leading-snug" style={{ color: p.mute }}>
            {untilLabel
              ? <>Your account starts on Standard until <strong style={{ color: p.ink }}>{untilLabel}</strong>: all 23 themes, your own domain, up to 20 books, bundles and more. </>
              : <>New accounts start on Standard: all 23 themes, your own domain, up to 20 books, bundles and more. </>}
            Then it moves to the Free plan automatically. No card, nothing to cancel, nothing deleted.
            Keep Standard any time for $9.99/month.
          </p>
          {offerEndsLabel && (
            <p className="mt-2 text-xs font-semibold" style={{ color: p.accent }}>
              For accounts created by {offerEndsLabel}.
            </p>
          )}
        </div>
        {!hideCta && (
          <Link
            href="/register"
            className="shrink-0 inline-flex items-center justify-center min-h-11 rounded-lg px-6 py-3 text-base font-bold transition-transform hover:scale-[1.03]"
            style={{ background: p.btnBg, color: p.btnInk }}
          >
            Start my {days} days free →
          </Link>
        )}
      </div>
    </div>
  );
}
