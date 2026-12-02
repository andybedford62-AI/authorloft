"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SOCIAL_PROMOTE_TABS, activeSocialPromoteTab } from "@/lib/social-promote-tabs";

export function SocialPromoteTabs() {
  const active = activeSocialPromoteTab(usePathname());
  return (
    <div className="border-b border-gray-200">
      <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Social Promote">
        {SOCIAL_PROMOTE_TABS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={active === href ? "page" : undefined}
            className={`whitespace-nowrap px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              active === href
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
