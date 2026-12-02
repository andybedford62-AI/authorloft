"use client";

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import type { BannerAnnouncement } from "@/lib/announcements";

// Inline colours, like the trial/renewal banners, so it reads the same in the
// light and dark admin themes without dark-mode allowlist entries.
const colors = { bg: "#fdf8ec", border: "#e8d49a", text: "#5c4a12", btnBg: "#b8892e", btnText: "#fff" };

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

  const button = "flex-shrink-0 text-xs font-semibold px-3 py-1 rounded-md whitespace-nowrap transition-opacity hover:opacity-80";
  const buttonStyle = { background: colors.btnBg, color: colors.btnText };

  return (
    <div
      role="region"
      aria-label="What's new"
      style={{ background: colors.bg, borderBottom: `1px solid ${colors.border}`, color: colors.text }}
      className="px-6 py-2.5 flex items-center justify-between gap-4 text-sm"
    >
      <span className="min-w-0">
        <strong>New: {title}</strong>
        <span className="hidden sm:inline"> · </span>
        <span className="block sm:inline">{body}</span>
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
