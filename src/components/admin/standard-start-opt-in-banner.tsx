"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/lib/use-toast";
import { promoPalette } from "@/components/marketing/standard-start-promo";

// Offer for existing Free authors while the Standard-start promotion is open.
// One click starts it, after a confirm that spells out the end date and what
// happens after. "Not now" hides it on this browser.
export function StandardStartOptInBanner({
  offerName, days, endsIfStartedToday, offerEndsAt,
}: {
  offerName: string;
  days: number;
  /** Formatted end date if they start today. */
  endsIfStartedToday: string;
  /** Formatted last day of the offer, or null. */
  offerEndsAt: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);
  const key = `al_std_start_hide:${offerName}`;

  useEffect(() => { setHidden(localStorage.getItem(key) === "1"); }, [key]);
  if (hidden) return null;
  const p = promoPalette(offerName);

  async function start() {
    const ok = window.confirm(
      `${offerName}: start ${days} days of Standard, free?\n\n` +
      `• Standard runs until ${endsIfStartedToday}.\n` +
      `• Then your account moves back to the Free plan automatically.\n` +
      `• No card needed, nothing to cancel, and nothing you make is deleted.\n` +
      `• You can only use this once.`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/standard-start", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { toast("error", json.error ?? "Couldn't start it. Please try again."); return; }
      toast("success", `Standard is on until ${endsIfStartedToday}.`);
      router.refresh();
    } catch {
      toast("error", "Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
      style={{ background: p.bg, color: p.ink, borderBottom: `3px solid ${p.border}` }}
    >
      <span>
        {p.emoji.lead} <strong>{offerName}: try Standard free for {days} days.</strong>
        {" "}All 23 themes, custom domain, up to 20 books, bundles and more. Then back to Free automatically, nothing deleted, no card.
        {offerEndsAt && <> Start by {offerEndsAt}.</>}
      </span>
      <span className="flex flex-shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => { localStorage.setItem(key, "1"); setHidden(true); }}
          className="text-xs font-semibold px-3 py-1 rounded-md whitespace-nowrap border transition-opacity hover:opacity-80"
          style={{ borderColor: p.border, color: p.ink }}
        >
          Not now
        </button>
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="text-xs font-semibold px-3 py-1 rounded-md whitespace-nowrap transition-opacity hover:opacity-80 disabled:opacity-50"
          style={{ background: p.btnBg, color: p.btnInk }}
        >
          {busy ? "Starting…" : `Start my ${days} days`}
        </button>
      </span>
    </div>
  );
}
