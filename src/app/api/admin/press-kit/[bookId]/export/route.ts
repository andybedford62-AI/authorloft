import { NextRequest, NextResponse } from "next/server";
import { authorizePressKit } from "@/lib/press-kit-auth";
import { enforceRateLimit } from "@/lib/api-rate-limit";
import { loadPressKit } from "@/lib/press-kit-load";
import { exportBlockers } from "@/lib/press-kit-data";
import { renderPressKitPng, pressKitPdf, PressKitRenderError } from "@/lib/press-kit-render";

export const maxDuration = 60;

/** Sent as a stream: a full-size flyer can exceed the buffered response limit. */
function file(bytes: Buffer, type: string, disposition: string) {
  const stream = new Blob([new Uint8Array(bytes)]).stream();
  return new NextResponse(stream, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": disposition,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ bookId: string }> }) {
  const auth = await authorizePressKit(params);
  if (auth.error) return auth.error;
  const limited = await enforceRateLimit(req, { bucket: "press-kit-export", maxRequests: 20, windowSeconds: 60, userId: auth.authorId });
  if (limited) return limited;

  const format = req.nextUrl.searchParams.get("format") ?? "png";
  if (!["preview", "png", "pdf"].includes(format)) {
    return NextResponse.json({ error: "Unknown format" }, { status: 400 });
  }

  const kit = await loadPressKit(auth.authorId, auth.bookId);
  if (!kit) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const blockers = exportBlockers(kit.fields);
  if (blockers.length) return NextResponse.json({ error: blockers.join(" ") }, { status: 422 });

  try {
    const png = await renderPressKitPng({
      fields:        kit.fields,
      customAccent:  kit.author.plan?.tier === "PREMIUM" ? kit.author.customAccentColor : null,
      backgroundUrl: kit.book.pressKit?.backgroundImageUrl ?? null,
      scale:         format === "preview" ? 0.75 : 2,
    });
    const name = `${kit.book.slug.replace(/[^a-z0-9-]/gi, "")}-book-promo`;
    if (format === "pdf") {
      return file(await pressKitPdf(png, kit.fields.title), "application/pdf", `attachment; filename="${name}.pdf"`);
    }
    return file(png, "image/png", `${format === "png" ? "attachment" : "inline"}; filename="${name}.png"`);
  } catch (err) {
    if (err instanceof PressKitRenderError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("[press-kit/export]", err);
    return NextResponse.json({ error: "The promo couldn't be created. Please try again." }, { status: 500 });
  }
}
