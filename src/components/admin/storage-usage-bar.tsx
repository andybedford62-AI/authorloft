"use client";

import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";
import { formatStorageSize } from "@/lib/storage-quota-format";

/** Settings → Billing: "X MB of Y used" for the plan's storage limit. */
export function StorageUsageBar() {
  const [usage, setUsage] = useState<{ usedBytes: number; limitBytes: number | null } | null>(null);

  useEffect(() => {
    fetch("/api/admin/storage-usage")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && typeof d.usedBytes === "number" && setUsage(d))
      .catch(() => {});
  }, []);

  if (!usage) return null;
  const { usedBytes, limitBytes } = usage;
  const pct = limitBytes ? Math.min(100, Math.round((usedBytes / limitBytes) * 100)) : 0;
  const near = limitBytes !== null && pct >= 80;

  return (
    <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-gray-400" /> Storage
        </p>
        <p className="text-xs text-gray-500">
          {limitBytes === null
            ? `${formatStorageSize(usedBytes)} used · unlimited`
            : `${formatStorageSize(usedBytes)} of ${formatStorageSize(limitBytes)} used`}
        </p>
      </div>
      {limitBytes !== null && (
        <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
          <div
            className={`h-full rounded-full ${near ? "bg-amber-500" : "bg-blue-600"}`}
            style={{ width: `${Math.max(pct, usedBytes > 0 ? 1 : 0)}%` }}
          />
        </div>
      )}
      {near && (
        <p className="text-xs text-amber-700 mt-2">
          You&apos;re close to your plan&apos;s storage. Delete files you no longer need, or upgrade for more space. Nothing you&apos;ve stored is ever deleted.
        </p>
      )}
    </div>
  );
}
