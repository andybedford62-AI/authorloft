// Super Admin → Social Promote: one menu link, five tabs (each its own route,
// so existing links — e.g. the abuse-check email's /log link — keep working).

export const SOCIAL_PROMOTE_BASE = "/super-admin/social-promote";

export const SOCIAL_PROMOTE_TABS = [
  { href: `${SOCIAL_PROMOTE_BASE}/platforms`,   label: "Platforms"      },
  { href: `${SOCIAL_PROMOTE_BASE}/promo-types`, label: "Promo Types"    },
  { href: `${SOCIAL_PROMOTE_BASE}/prompts`,     label: "Prompts & Test" },
  { href: `${SOCIAL_PROMOTE_BASE}/log`,         label: "Generation Log" },
  { href: `${SOCIAL_PROMOTE_BASE}/settings`,    label: "Settings"       },
] as const;

/** The tab for the current path (subpaths included), or null. */
export function activeSocialPromoteTab(pathname: string): string | null {
  return SOCIAL_PROMOTE_TABS.find((t) => pathname === t.href || pathname.startsWith(t.href + "/"))?.href ?? null;
}
