"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { promoPalette } from "./standard-start-promo";

type Offer = { name: string; days: number; offerEndsLabel: string | null } | null;

// Thin bar across the top of every marketing page while the Standard-start
// offer is live. Fetched in the browser so it switches off by itself when the
// offer ends, even on pages that are built once. Dismissible for the visit.
export function StandardStartPromoBar() {
  const [offer, setOffer] = useState<Offer>(null);

  useEffect(() => {
    if (sessionStorage.getItem("al_promo_bar_hidden") === "1") return;
    fetch("/api/public/standard-start").then((r) => r.json()).then(setOffer).catch(() => {});
  }, []);

  if (!offer) return null;
  const p = promoPalette(offer.name);

  return (
    <div className="relative" style={{ background: p.bg, color: p.ink, borderBottom: `2px solid ${p.border}` }}>
      <div aria-hidden style={{ height: 4, background: p.stripe }} />
      <div className="max-w-6xl mx-auto px-10 py-2.5 text-center text-sm leading-snug">
        <span className="font-extrabold" style={{ color: p.accent }}>{p.emoji.lead} {offer.name}:</span>{" "}
        <span className="font-semibold">{offer.days} days of Standard, free.</span>{" "}
        <span style={{ color: p.mute }}>
          Then Free automatically. No card, nothing deleted.
          {offer.offerEndsLabel && <> Sign up by {offer.offerEndsLabel}.</>}
        </span>{" "}
        <Link href="/register" className="ml-1 inline-block rounded-md px-3 py-1 text-xs font-bold whitespace-nowrap" style={{ background: p.btnBg, color: p.btnInk }}>
          Start free →
        </Link>
      </div>
      <button
        type="button"
        aria-label="Hide this offer"
        onClick={() => { sessionStorage.setItem("al_promo_bar_hidden", "1"); setOffer(null); }}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded hover:bg-white/10"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
