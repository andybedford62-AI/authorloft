import { describe, it, expect } from "vitest";
import { fitsStorageLimit, declaredSize } from "@/lib/storage-quota";
import { formatStorageSize } from "@/lib/storage-quota-format";

const MB = 1_000_000;

describe("fitsStorageLimit", () => {
  it("allows uploads up to the limit, refuses past it", () => {
    expect(fitsStorageLimit({ usedBytes: 90 * MB, incomingBytes: 10 * MB, maxStorageMb: 100, isSuperAdmin: false })).toBe(true);
    expect(fitsStorageLimit({ usedBytes: 90 * MB, incomingBytes: 10 * MB + 1, maxStorageMb: 100, isSuperAdmin: false })).toBe(false);
  });

  it("no limit on the plan = unlimited", () => {
    expect(fitsStorageLimit({ usedBytes: 10_000 * MB, incomingBytes: MB, maxStorageMb: null, isSuperAdmin: false })).toBe(true);
  });

  it("super admins are exempt", () => {
    expect(fitsStorageLimit({ usedBytes: 500 * MB, incomingBytes: MB, maxStorageMb: 100, isSuperAdmin: true })).toBe(true);
  });

  it("already over (e.g. after a downgrade): any new upload is refused", () => {
    expect(fitsStorageLimit({ usedBytes: 200 * MB, incomingBytes: 1, maxStorageMb: 100, isSuperAdmin: false })).toBe(false);
  });
});

describe("declaredSize", () => {
  it("accepts positive numbers and numeric strings only", () => {
    expect(declaredSize(1234)).toBe(1234);
    expect(declaredSize("2048")).toBe(2048);
    expect(declaredSize(-5)).toBe(0);
    expect(declaredSize("abc")).toBe(0);
    expect(declaredSize(undefined)).toBe(0);
  });
});

describe("formatStorageSize", () => {
  it("formats KB, MB and GB", () => {
    expect(formatStorageSize(512_000)).toBe("512 KB");
    expect(formatStorageSize(9.3 * MB)).toBe("9.3 MB");
    expect(formatStorageSize(5000 * MB)).toBe("5.0 GB");
  });
});
