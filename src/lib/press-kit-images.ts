// Loads author images for the flyer. Server-only. Only our own storage is
// fetched, and everything is converted: the renderer can't read WebP.

import sharp from "sharp";

const MAX_BYTES = 15 * 1024 * 1024;

export type FlyerImage = { src: string; width: number; height: number };

export function isOwnStorageUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const own = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return u.origin === own.origin && u.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

/** Resizes to `width`×`height`: "inside" keeps the whole picture, "cover" crops to fill. */
export async function toFlyerImage(
  input: Buffer, width: number, height: number, fit: "inside" | "cover", format: "png" | "jpeg",
): Promise<FlyerImage> {
  const pipeline = sharp(input, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize({ width: Math.round(width), height: Math.round(height), fit });
  const { data, info } = await (format === "png" ? pipeline.png() : pipeline.jpeg({ quality: 88 }))
    .toBuffer({ resolveWithObject: true });
  return { src: `data:image/${format};base64,${data.toString("base64")}`, width: info.width, height: info.height };
}

export async function loadFlyerImage(
  url: string, width: number, height: number, fit: "inside" | "cover", format: "png" | "jpeg",
): Promise<FlyerImage | null> {
  if (!isOwnStorageUrl(url)) return null;
  try {
    const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10_000) });
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES) return null;
    return await toFlyerImage(bytes, width, height, fit, format);
  } catch (err) {
    console.warn("[press-kit] image failed:", url, err);
    return null;
  }
}
