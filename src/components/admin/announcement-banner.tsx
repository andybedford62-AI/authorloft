"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";
import type { BannerAnnouncement } from "@/lib/announcements";

// Inline colours, like the trial/renewal banners, so it reads the same in the
// light and dark admin themes without dark-mode allowlist entries. Deep blue
// with gold (Vault palette): the earlier pale gold (#fdf8ec) matched the cream
// admin page (#faf8f5) and didn't stand out. White on #1e3a8a ≈ 10:1 contrast.
const colors = {
  bg: "#1e3a8a", border: "#e0b44c", text: "#ffffff", muted: "#dbe4ff",
  badgeBg: "#e0b44c", badgeText: "#1e2a4a", btnBg: "#f2c14e", btnText: "#1e2a4a",
};

/** `preview` (Super Admin form): nothing is recorded and links don't navigate. */
export function AnnouncementBanner({ announcement, preview = false }: { announcement: BannerAnnouncement; preview?: boolean }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  const { id, title, body, ctaLabel, ctaUrl } = announcement;

  function dismiss() {
    if (preview) return;
    setHidden(true);
    fetch(`/api/admin/announcements/${id}/dismiss`, { method: "POST" }).catch(() => {});
  }
  const stopInPreview = preview ? (e: React.MouseEvent) => e.preventDefault() : undefined;

  const button = "flex-shrink-0 text-xs font-bold px-3.5 py-1.5 rounded-md shadow-sm whitespace-nowrap transition-opacity hover:opacity-80";
  const buttonStyle = { background: colors.btnBg, color: colors.btnText };

  return (
    <div
      role="region"
      aria-label="What's new"
      style={{ background: colors.bg, borderBottom: `3px solid ${colors.border}`, color: colors.text }}
      className="px-6 py-3 flex items-center justify-between gap-4 text-sm shadow-md"
    >
      <span className="min-w-0 flex items-start sm:items-center gap-2.5">
        <span
          className="flex-shrink-0 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full"
          style={{ background: colors.badgeBg, color: colors.badgeText }}
        >
          <Sparkles className="h-3 w-3" /> New
        </span>
        <span className="min-w-0">
          <strong>{title}</strong>
          <span className="hidden sm:inline" style={{ color: colors.muted }}> · </span>
          <span className="block sm:inline" style={{ color: colors.muted }}>{body}</span>
        </span>
      </span>
      <span className="flex items-center gap-2 flex-shrink-0">
        {ctaLabel && ctaUrl && (ctaUrl.startsWith("/")
          ? <Link href={ctaUrl} onClick={stopInPreview} className={button} style={buttonStyle}>{ctaLabel}</Link>
          : <a href={ctaUrl} onClick={stopInPreview} target="_blank" rel="noopener noreferrer" className={button} style={buttonStyle}>{ctaLabel}</a>)}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          title="Dismiss"
          className="p-1 rounded-md transition-opacity hover:opacity-70"
        >
          <X className="h-4 w-4" />
        </button>
      </span>
    </div>
  );
}
