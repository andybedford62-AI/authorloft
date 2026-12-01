// Turns flyer fields into a PNG (next/og), and wraps that picture in a PDF so
// both downloads look identical. Server-only.

import { readFile } from "fs/promises";
import path from "path";
import { ImageResponse } from "next/og";
import { createElement } from "react";
import { Document, Page, Image, renderToBuffer } from "@react-pdf/renderer";
import QRCode from "react-qr-code";
import sharp from "sharp";
import { BookOpen, Library, Mail, Tablet, type LucideIcon } from "lucide-react";
import { accentAsTextOn } from "@/lib/color-contrast";
import type { PressKitFields } from "@/lib/press-kit-data";
import { paletteFor } from "@/lib/press-kit-palettes";
import { loadFlyerImage } from "@/lib/press-kit-images";
import { PressKitFlyer, FLYER_WIDTH, FLYER_HEIGHT } from "@/lib/press-kit-template";

const FONT_FILES = [
  ["Cinzel",      "cinzel-latin",          400, "normal"], ["Cinzel",      "cinzel-latin",          700, "normal"],
  ["CinzelExt",   "cinzel-latin-ext",      400, "normal"], ["CinzelExt",   "cinzel-latin-ext",      700, "normal"],
  ["Garamond",    "eb-garamond-latin",     400, "normal"], ["Garamond",    "eb-garamond-latin",     700, "normal"],
  ["Garamond",    "eb-garamond-latin",     400, "italic"], ["Garamond",    "eb-garamond-latin",     700, "italic"],
  ["GaramondExt", "eb-garamond-latin-ext", 400, "normal"], ["GaramondExt", "eb-garamond-latin-ext", 700, "normal"],
  ["GaramondExt", "eb-garamond-latin-ext", 400, "italic"], ["GaramondExt", "eb-garamond-latin-ext", 700, "italic"],
] as const;

async function loadFonts() {
  const dir = path.join(process.cwd(), "src", "assets", "press-kit-fonts");
  return Promise.all(FONT_FILES.map(async ([name, file, weight, style]) => ({
    name, weight, style, data: await readFile(path.join(dir, `${file}-${weight}-${style}.woff`)),
  })));
}

/** Line icons from lucide-react, as data URIs the renderer can draw. */
async function flyerIcons(color: string) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const uri = (icon: LucideIcon) => `data:image/svg+xml;base64,${
    Buffer.from(renderToStaticMarkup(createElement(icon, { color, size: 96, strokeWidth: 1.8 }))).toString("base64")}`;
  return { paperback: uri(BookOpen), hardcover: uri(Library), ebook: uri(Tablet), mail: uri(Mail) };
}

async function qrDataUri(value: string): Promise<string> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const svg = renderToStaticMarkup(createElement(QRCode, { value, size: 256, level: "M" }));
  const png = await sharp(Buffer.from(svg), { density: 288 }).resize(600, 600, { kernel: "nearest" }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

export class PressKitRenderError extends Error {}

export async function renderPressKitPng(opts: {
  fields: PressKitFields;
  /** Premium custom accent; null = the flyer's gold. */
  customAccent: string | null;
  backgroundUrl: string | null;
  /** 2 = 2400×3000. */
  scale: number;
}): Promise<Buffer> {
  const { fields, scale } = opts;

  const [cover, photo, background, qr, fonts] = await Promise.all([
    // Cover is sized for scale 2; the template shrinks it for previews.
    fields.coverUrl ? loadFlyerImage(fields.coverUrl, 652, 952, "inside", "png") : null,
    fields.photoUrl ? loadFlyerImage(fields.photoUrl, 192 * scale, 192 * scale, "cover", "png") : null,
    opts.backgroundUrl
      ? loadFlyerImage(opts.backgroundUrl, FLYER_WIDTH * scale, FLYER_HEIGHT * scale, "cover", "jpeg")
      : null,
    qrDataUri(fields.qrUrl),
    loadFonts(),
  ]);

  if (!cover) {
    throw new PressKitRenderError("The book cover couldn't be loaded. Upload it again on the book's page.");
  }
  if (opts.backgroundUrl && !background) {
    throw new PressKitRenderError("The background image couldn't be loaded. Upload it again.");
  }

  const accent = opts.customAccent ? accentAsTextOn(opts.customAccent, paletteFor(fields.palette).mid) : paletteFor(fields.palette).accent;

  const response = new ImageResponse(
    <PressKitFlyer fields={fields} accent={accent} scale={scale} cover={cover} photo={photo} background={background} qr={qr} icons={await flyerIcons(accent)} />,
    { width: FLYER_WIDTH * scale, height: FLYER_HEIGHT * scale, fonts },
  );
  return Buffer.from(await response.arrayBuffer());
}

export async function pressKitPdf(png: Buffer, title: string): Promise<Buffer> {
  // JPEG keeps the PDF small enough to email.
  const data = await sharp(png).jpeg({ quality: 92 }).toBuffer();
  return renderToBuffer(
    <Document title={`${title} — Book Promo`}>
      <Page size={[576, 720]}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={{ data, format: "jpg" }} style={{ width: 576, height: 720 }} />
      </Page>
    </Document>,
  );
}
