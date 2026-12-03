// Client-safe storage size formatting (storage-quota.ts is server-only).
// Decimal units, matching the plan storage shown on pricing and /features.

export function formatStorageSize(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${Math.max(0, Math.round(bytes / 1e3))} KB`;
}
