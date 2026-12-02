import { canAccessFeature, DEFAULT_GATES } from "@/lib/feature-gates";
import { CONTENT_TYPES, type ContentType } from "@/lib/admin-content-types";
import {
  LayoutDashboard,
  BarChart2,
  BookOpen,
  BookMarked,
  Tag,
  Sparkles,
  Library,
  Palette,
  Paintbrush,
  Mail,
  Inbox,
  LifeBuoy,
  ShoppingBag,
  Settings,
  Users,
  CreditCard,
  FileText,
  Newspaper,
  Shield,
  BookText,
  Bot,
  Search,
  Megaphone,
  Receipt,
  HelpCircle,
  Scale,
  Globe,
  Ticket,
  Star,
  Share2,
  FolderTree,
  Download,
  SlidersHorizontal,
  Send,
  Award,
  Layers,
  ListChecks,
  Package,
  GraduationCap,
  Music,
  Gift,
  FileImage,
} from "lucide-react";

// Nav data shared between the sidebar and the command-palette search — a
// single source of truth so the two never drift out of sync. Both build their
// lists with buildAdminNav() below. Plan: docs/ADMIN_MENU_SIMPLIFICATION_PLAN.md.

export interface NavItem {
  href:      string;
  label:     string;
  icon:      React.ElementType;
  external?: boolean;
  exact?:    boolean; // active-state match is pathname === href, not startsWith
  gateKey?:      string;  // use another page's feature gate (default: href)
  /** Shown only to authors who create this type (see admin-content-types.ts). */
  contentType?:  ContentType;
}

export interface NavGroup {
  key:         string;
  label:       string;
  defaultOpen: boolean;
  items:       NavItem[];
}

export const ADMIN_PINNED_ITEMS: NavItem[] = [
  { href: "/admin/dashboard",       label: "Dashboard",        icon: LayoutDashboard },
  { href: "/admin/getting-started", label: "Getting Started",  icon: ListChecks      },
  { href: "/admin/analytics",       label: "Analytics",        icon: BarChart2       },
  { href: "/admin/messages",        label: "Messages",         icon: Inbox           },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    key: "content", label: "Content", defaultOpen: true,
    items: [
      { href: "/admin/books",      label: "Books",      icon: BookOpen,      contentType: "books"   },
      { href: "/admin/series",     label: "Series",     icon: Library,       contentType: "books"   },
      { href: "/admin/bundles",    label: "Bundles",    icon: Package,       contentType: "books"   },
      { href: "/admin/flip-books", label: "Flip Books", icon: BookMarked,    contentType: "books"   },
      { href: "/admin/arcs",       label: "ARCs",       icon: Gift,          contentType: "books"   },
      { href: "/admin/courses",    label: "Courses",    icon: GraduationCap, contentType: "courses" },
      { href: "/admin/music",      label: "Music",      icon: Music,         contentType: "music"   },
    ],
  },
  {
    key: "website", label: "Website", defaultOpen: true,
    items: [
      { href: "/admin/pages",          label: "Pages",                 icon: FileText   },
      { href: "/admin/blog",           label: "Blog",                  icon: Newspaper  },
      { href: "/admin/appearance",     label: "Appearance",            icon: Paintbrush },
      { href: "/admin/branding",       label: "Branding",              icon: Palette    },
      { href: "/admin/search-engines", label: "Search Engines",        icon: Globe      },
      { href: "/admin/legal",          label: "Legal Pages",           icon: Scale      },
      { href: "/admin/compliance",     label: "Reader Privacy (GDPR)", icon: Shield     },
    ],
  },
  {
    key: "marketing", label: "Marketing", defaultOpen: true,
    items: [
      { href: "/admin/newsletter",     label: "Newsletter",      icon: Mail                                },
      { href: "/admin/promote",        label: "Promote",         icon: Send                                },
      { href: "/admin/book-promo",     label: "Book Promo",      icon: FileImage, contentType: "books"     },
      { href: "/admin/media-kit",      label: "Media Kit",       icon: Megaphone, contentType: "books"     },
      { href: "/admin/specials",       label: "Specials",        icon: Sparkles                            },
      { href: "/admin/discount-codes", label: "Discount Codes",  icon: Tag                                 },
      { href: "/admin/feedback",       label: "Reader Feedback", icon: Star                                },
    ],
  },
  {
    key: "sales", label: "Sales", defaultOpen: false,
    items: [
      { href: "/admin/sales",    label: "Orders",         icon: ShoppingBag },
      { href: "/admin/invoices", label: "Invoices & Tax", icon: Receipt     },
    ],
  },
];

/** Always shown below the groups. */
export const ADMIN_BOTTOM_ITEMS: NavItem[] = [
  { href: "/admin/ai-assistant", label: "AI Assistant",   icon: Bot        },
  { href: "/admin/seo-audit",    label: "SEO Audit",      icon: Search     },
  { href: "/admin/settings",     label: "Settings",       icon: Settings   },
  { href: "/admin/help",         label: "Help & Support", icon: HelpCircle },
];

/** Where "+ Add Courses or Music" and Settings → What do you create? live. */
export const CONTENT_TYPES_SETTINGS_HREF = "/admin/settings?tab=account#content-types";

// ── Builder ────────────────────────────────────────────────────────────────

export interface BuiltNavItem extends NavItem {
  /** Plan is below the item's Feature Gate (super admins are never locked). */
  locked:       boolean;
  requiredTier: string;
  /** False when the author doesn't create this item's content type. The page
   *  still works by URL and is still listed in search. */
  inMenu:       boolean;
}

export interface BuiltNavGroup extends Omit<NavGroup, "items"> {
  items: BuiltNavItem[];
}

export interface AdminNav {
  pinned: BuiltNavItem[];
  groups: BuiltNavGroup[];
  bottom: BuiltNavItem[];
  /** Content types not in the menu — drives the "+ Add …" link. */
  missingTypes: ContentType[];
}

/**
 * The author menu for one author. Removes DISABLED items, marks locked items
 * and moves them to the end of their group, and marks items whose content
 * type the author doesn't create as not in the menu.
 */
export function buildAdminNav(opts: {
  contentTypes: readonly ContentType[];
  planTier:     string;
  featureGates: Record<string, string>;
  isSuperAdmin: boolean;
}): AdminNav {
  const { contentTypes, planTier, featureGates, isSuperAdmin } = opts;

  const build = (items: NavItem[]): BuiltNavItem[] => {
    const built = items
      .map((it) => {
        const key = it.gateKey ?? it.href;
        const requiredTier = featureGates[key] ?? DEFAULT_GATES[key] ?? "FREE";
        return {
          ...it,
          requiredTier,
          locked: !isSuperAdmin && !canAccessFeature(key, planTier, featureGates),
          inMenu: !it.contentType || contentTypes.includes(it.contentType),
        };
      })
      .filter((it) => it.requiredTier !== "DISABLED");
    // Stable: open items first, locked ones after, each keeping its order.
    return [...built.filter((it) => !it.locked), ...built.filter((it) => it.locked)];
  };

  return {
    pinned: build(ADMIN_PINNED_ITEMS),
    groups: NAV_GROUPS.map((g) => ({ ...g, items: build(g.items) })),
    bottom: build(ADMIN_BOTTOM_ITEMS),
    missingTypes: CONTENT_TYPES.filter((t) => !contentTypes.includes(t)),
  };
}

// ── Super Admin ─────────────────────────────────────────────────────────────

/** Admin-side pages that belong to the Platform menu. */
const PLATFORM_ADMIN_PATHS = ["/admin/genres", "/admin/course-categories"];

/** Sidebar mode for a super admin: the Platform menu or their own site's menu. */
export function isPlatformPath(pathname: string): boolean {
  const under = (p: string) => pathname === p || pathname.startsWith(p + "/");
  return under("/super-admin") || PLATFORM_ADMIN_PATHS.some(under);
}

export const SUPER_ADMIN_PINNED_ITEMS: NavItem[] = [
  { href: "/super-admin", label: "Platform Dashboard", icon: LayoutDashboard, exact: true },
];

export const SUPER_ADMIN_GROUPS: NavGroup[] = [
  {
    key: "sa-authors", label: "Authors", defaultOpen: true,
    items: [
      { href: "/super-admin/authors",         label: "All Authors",     icon: Users },
      { href: "/super-admin/access-requests", label: "Access Requests", icon: Inbox },
      { href: "/super-admin/support-tickets",  label: "Support Tickets", icon: LifeBuoy },
      { href: "/super-admin/announcements",    label: "Announcements",   icon: Megaphone },
    ],
  },
  {
    key: "sa-billing", label: "Billing & Plans", defaultOpen: false,
    items: [
      { href: "/super-admin/plans",          label: "Plans",         icon: CreditCard        },
      { href: "/super-admin/coupons",        label: "Coupons",       icon: Ticket            },
      { href: "/super-admin/feature-config", label: "Feature Gates", icon: SlidersHorizontal },
      { href: "/super-admin/badges",         label: "Achievement Badges", icon: Award        },
    ],
  },
  {
    key: "sa-marketing", label: "Marketing", defaultOpen: false,
    items: [
      { href: "/super-admin/blog",               label: "Blog & News",        icon: Newspaper },
      { href: "/super-admin/subscribers",        label: "News Subscribers",   icon: Mail      },
      { href: "/super-admin/guides",             label: "Guides",             icon: BookText   },
      { href: "/super-admin/resources",          label: "Resources",          icon: Globe     },
      { href: "/super-admin/resource-downloads", label: "Resource Downloads", icon: Download   },
      { href: "/super-admin/categories",         label: "Content Categories", icon: FolderTree },
      { href: "/super-admin/social",             label: "Social Media",       icon: Share2     },
      { href: "/super-admin/faqs",               label: "FAQs",               icon: HelpCircle },
    ],
  },
  {
    key: "sa-social-promote", label: "Social Promote", defaultOpen: false,
    items: [
      { href: "/super-admin/social-promote/platforms",   label: "Platforms",       icon: Share2     },
      { href: "/super-admin/social-promote/promo-types", label: "Promo Types",     icon: Layers     },
      { href: "/super-admin/social-promote/prompts",     label: "Prompts & Test",  icon: Sparkles   },
      { href: "/super-admin/social-promote/log",         label: "Generation Log",  icon: ListChecks },
      { href: "/super-admin/social-promote/settings",    label: "Settings",        icon: Settings   },
    ],
  },
  {
    key: "sa-platform", label: "Platform", defaultOpen: false,
    items: [
      { href: "/admin/genres",           label: "Genres",             icon: Tag        },
      { href: "/admin/course-categories",label: "Course Categories",  icon: FolderTree },
      { href: "/super-admin/help",       label: "Help Articles",      icon: HelpCircle },
      { href: "/super-admin/legal",      label: "Platform Legal",     icon: Shield     },
      { href: "/super-admin/settings",   label: "Platform Settings",  icon: Settings   },
    ],
  },
];
