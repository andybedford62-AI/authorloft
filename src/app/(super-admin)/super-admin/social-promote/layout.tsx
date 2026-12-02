import { SocialPromoteTabs } from "@/components/super-admin/social-promote-tabs";

// One Super Admin menu link for Social Promote; its five pages are tabs.
export default function SocialPromoteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Social Promote</h1>
        <SocialPromoteTabs />
      </div>
      {children}
    </div>
  );
}
