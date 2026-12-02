import { redirect } from "next/navigation";
import { SOCIAL_PROMOTE_TABS } from "@/lib/social-promote-tabs";

// /super-admin/social-promote opens the first tab.
export default function SocialPromotePage() {
  redirect(SOCIAL_PROMOTE_TABS[0].href);
}
