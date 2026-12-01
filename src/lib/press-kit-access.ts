// Preview switch for the new per-book Press Kit, which sits beside the original
// Media Kit. Server-only: reads PRESS_KIT_PREVIEW_AUTHORS (comma-separated slugs).

export function isPressKitPreview(slug: string | null | undefined): boolean {
  if (!slug) return false;
  return (process.env.PRESS_KIT_PREVIEW_AUTHORS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(slug.toLowerCase());
}
