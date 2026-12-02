// Server-side Feature Gates check: reads the Super Admin saved gates and
// applies the same rule as the sidebar (canAccessFeature).
import { prisma } from "@/lib/db";
import { canAccessFeature, DEFAULT_GATES } from "@/lib/feature-gates";

export async function getFeatureGates(): Promise<Record<string, string>> {
  const config = await prisma.planFeatureConfig.findUnique({ where: { id: "singleton" } });
  return (config?.gates as Record<string, string> | null) ?? {};
}

export type FeatureAccess = { allowed: boolean; required: string };

export async function checkFeatureAccess(featureKey: string, planTier: string | null | undefined): Promise<FeatureAccess> {
  const gates    = await getFeatureGates();
  const required = gates[featureKey] ?? DEFAULT_GATES[featureKey] ?? "FREE";
  return { allowed: canAccessFeature(featureKey, planTier ?? "FREE", gates), required };
}
