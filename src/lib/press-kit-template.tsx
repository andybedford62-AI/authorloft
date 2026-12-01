// The one-page flyer, drawn by next/og (flexbox only: every box with more than
// one child needs display:flex). Sizes are on a 1200×1500 grid; `scale` sets
// the output resolution.

import type { CSSProperties } from "react";
import { siFacebook, siInstagram, siTiktok, siX, siYoutube } from "simple-icons";
import type { PressKitFields } from "@/lib/press-kit-data";
import type { FlyerImage } from "@/lib/press-kit-images";
import { paletteFor } from "@/lib/press-kit-palettes";

export const FLYER_WIDTH  = 1200;
export const FLYER_HEIGHT = 1500;

export const FLYER_GOLD = "#d4a94a";
const WHITE = "#f4f7fa";

const HEAD = "Cinzel, CinzelExt";
const BODY = "Garamond, GaramondExt";

/** Official marks from the simple-icons library, drawn in one colour. */
const SOCIAL_ICONS = {
  Facebook: siFacebook, Instagram: siInstagram, TikTok: siTiktok, YouTube: siYoutube, X: siX,
} as const;

const SILVER = "linear-gradient(180deg, #ffffff 0%, #eef3f7 40%, #aab8c5 66%, #f4f8fb 100%)";

/** Blends a #rrggbb colour toward white (amount > 0) or black (amount < 0). */
export function shade(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0;
  const part = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(v + (target - v) * Math.abs(amount)).toString(16).padStart(2, "0");
  };
  return `#${part(1)}${part(3)}${part(5)}`;
}

export type FlyerIcons = { paperback: string; hardcover: string; ebook: string; mail: string }; // data URIs

export type FlyerProps = {
  fields:     PressKitFields;
  accent:     string;
  scale:      number;
  cover:      FlyerImage;
  photo:      FlyerImage | null;
  background: FlyerImage | null;
  qr:         string; // data URI
  icons:      FlyerIcons;
};

/** First size whose character budget fits the text. */
function fit(text: string, steps: [number, number][], smallest: number): number {
  return steps.find(([max]) => text.length <= max)?.[1] ?? smallest;
}

const synopsisFontSize = (text: string) => fit(text, [[420, 25], [520, 23]], 21);

/**
 * How much to enlarge or shrink the book column's text so it fills the space
 * without running into the author band. The column is not clipped (clipping
 * made full-size downloads far slower), so this estimate must not run short.
 */
export function bookTextScale(f: PressKitFields, showReview: boolean): number {
  const synopsisSize = synopsisFontSize(f.synopsis);
  const height = (k: number) => {
    const lines = (text: string, size: number, width = 716) =>
      Math.ceil((text.length * size * 0.44) / width);
    const block = (text: string, size: number, leading: number, width?: number) =>
      lines(text, size, width) * size * leading;
    let h = 42;
    if (f.tagline) h += 10 + block(f.tagline, 31 * k, 1.15);
    h += 8;
    for (const p of f.synopsis.split(/\n+/).filter(Boolean)) h += 8 + block(p, synopsisSize * k, 1.22);
    if (f.highlights.length) {
      h += 46;
      for (const x of f.highlights) {
        h += 8 + block(x.heading, 21 * k, 1.18, 660) + block(x.line, 21 * k, 1.18, 660);
      }
    }
    if (showReview && f.review) h += 87 + block(f.review.quote, 21 * k, 1.2);
    return h;
  };
  return [1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.9, 0.8].find((k) => height(k) <= 630) ?? 0.75;
}

export function PressKitFlyer({ fields: f, accent, scale, cover, photo, background, qr, icons }: FlyerProps) {
  const u = (n: number) => n * scale;
  const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
    position: "absolute", left: u(x), top: u(y), width: u(w), height: u(h), display: "flex",
  });
  const column: CSSProperties = { display: "flex", flexDirection: "column" };
  const pal = paletteFor(f.palette);
  const light = shade(accent, 0.55);
  const dark = shade(accent, -0.28);
  const metal = `linear-gradient(180deg, ${light} 0%, ${accent} 46%, ${dark} 68%, ${light} 100%)`;
  const gradientText = (image: string): CSSProperties => ({
    backgroundImage: image, backgroundClip: "text", color: "transparent",
  });

  const ribbon = (label: string, width: number, size = 26) => (
    <div style={{ display: "flex", position: "relative", width: u(width), height: u(42), flexShrink: 0 }}>
      <svg width={u(width)} height={u(42)} viewBox={`0 0 ${width} 42`} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="m" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.5" stopColor={accent} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        </defs>
        <polygon points={`0,0 ${width},0 ${width - 18},42 0,42`} fill="url(#m)" />
      </svg>
      <div style={{
        display: "flex", width: u(width - 12), height: u(42), alignItems: "center", justifyContent: "center",
        fontFamily: HEAD, fontWeight: 700, fontSize: u(size), color: pal.ink, whiteSpace: "nowrap",
      }}>{label}</div>
    </div>
  );

  /** A gold line that fades out at its ends. */
  const rule = (width: number | "grow", vertical?: number) => (
    <div style={{
      display: "flex",
      ...(vertical ? { width: u(2), height: u(vertical) }
        : width === "grow" ? { flexGrow: 1, height: u(2) } : { width: u(width), height: u(2) }),
      backgroundImage: `linear-gradient(${vertical ? 180 : 90}deg, ${accent}00 0%, ${accent} 22%, ${light} 50%, ${accent} 78%, ${accent}00 100%)`,
    }} />
  );

  const prices = ([
    ["Paperback", f.prices.paperback, icons.paperback],
    ["Hardcover", f.prices.hardcover, icons.hardcover],
    ["eBook",     f.prices.ebook,     icons.ebook],
  ] as const).filter(([, v]) => v);
  // Shorter handles when there are more of them, so the row stays on one line.
  const handleMax = f.socials.length >= 5 ? 15 : f.socials.length === 4 ? 19 : 26;

  const details = ([
    ["Publication date", f.publicationDate?.toLocaleDateString("en-US", {
      year: "numeric", month: "short", day: "numeric", timeZone: "UTC",
    })],
    ["Genre",          f.genres.join(", ")],
    ["Series",         f.series],
    ["Pages",          f.pageCount ? String(f.pageCount) : null],
    ["ISBN",           f.isbn],
    ["Paperback ISBN", f.isbns.paperback],
    ["Hardcover ISBN", f.isbns.hardcover],
    ["eBook ISBN",     f.isbns.ebook],
  ] as const).filter(([, v]) => v);

  const titleSize = fit(f.title, [[12, 108], [18, 78], [28, 52]], 44);
  const titleWraps = f.title.length > 28;
  const synopsisSize = synopsisFontSize(f.synopsis);
  const bioSize = fit(f.bio, [[260, 20], [320, 18]], 17);
  const bioX = photo ? 662 : 444;
  const compact = details.length > 5;
  // A reader quote fills the space when there are few highlights.
  const review = f.highlights.length <= 2 ? f.review : null;
  const k = bookTextScale(f, !!review);

  return (
    <div style={{
      display: "flex", position: "relative", width: u(FLYER_WIDTH), height: u(FLYER_HEIGHT),
      background: `linear-gradient(180deg, ${pal.top} 0%, ${pal.mid} 42%, ${pal.bottom} 100%)`,
      color: WHITE, fontFamily: BODY,
    }}>
      {background && (
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img src={background.src} width={u(FLYER_WIDTH)} height={u(FLYER_HEIGHT)} style={{ position: "absolute", left: 0, top: 0 }} />
      )}
      {background && (
        <div style={{
          ...box(0, 0, FLYER_WIDTH, FLYER_HEIGHT),
          background: "linear-gradient(180deg, rgba(3,12,20,0.35) 0%, rgba(3,12,20,0.78) 20%, rgba(3,10,17,0.86) 100%)",
        }} />
      )}

      {/* Header */}
      <div style={{ ...box(40, 18, 1120, 226), ...column, alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {rule(180)}
          <div style={{ display: "flex", margin: `0 ${u(24)}px`, fontFamily: HEAD, fontWeight: 700, fontSize: u(46), whiteSpace: "nowrap", ...gradientText(metal) }}>{f.heading.toUpperCase()}</div>
          {rule(180)}
        </div>
        <div style={{
          display: "flex", justifyContent: "center", textAlign: "center", maxWidth: u(1120),
          fontFamily: HEAD, fontWeight: 700, fontSize: u(titleSize), lineHeight: 1.1,
          whiteSpace: titleWraps ? "normal" : "nowrap", ...gradientText(SILVER),
        }}>
          {f.title.toUpperCase()}
        </div>
        {f.subtitle && (
          <div style={{ display: "flex", fontStyle: "italic", fontSize: u(fit(f.subtitle, [[40, 42], [60, 32], [90, 26]], 22)), lineHeight: 1.1 }}>
            {f.subtitle}
          </div>
        )}
        <div style={{ display: "flex", marginTop: u(6), fontFamily: HEAD, fontSize: u(24), letterSpacing: u(5), color: accent }}>
          {`BY ${f.authorName.toUpperCase()}`}
        </div>
      </div>

      {/* Left column: cover, prices, QR */}
      <div style={{ ...box(44, 256, 360, 956), ...column, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", width: u(330), justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={cover.src} width={cover.width * (scale / 2)} height={cover.height * (scale / 2)} style={{ border: `${u(3)}px solid ${accent}` }} />
        </div>
        {(prices.length > 0 || f.retailers.length > 0) && (
          <div style={{ ...column, alignItems: "center", width: u(330) }}>
            {ribbon("GET YOUR COPY", 330, 24)}
            {prices.map(([label, value, icon]) => (
              <div key={label} style={{ display: "flex", alignItems: "center", width: u(290), marginTop: u(5), fontSize: u(25) }}>
                {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                <img src={icon} width={u(26)} height={u(26)} style={{ marginRight: u(14) }} />
                <span style={{ flexGrow: 1 }}>{label}</span><span style={{ fontWeight: 700 }}>{value}</span>
              </div>
            ))}
            {f.retailers.length > 0 && (
              <div style={{ display: "flex", justifyContent: "center", textAlign: "center", marginTop: u(8), fontSize: u(20), color: accent }}>
                {`Available at: ${f.retailers.slice(0, 3).join(", ")}`}
              </div>
            )}
          </div>
        )}
        <div style={{ ...column, alignItems: "center" }}>
          <div style={{ display: "flex", padding: u(10), background: "#ffffff" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={qr} width={u(150)} height={u(150)} />
          </div>
          <div style={{ display: "flex", marginTop: u(10) }}>
            {ribbon(f.qrLabel.toUpperCase(), 330, fit(f.qrLabel, [[24, 18], [32, 15]], 13))}
          </div>
        </div>
      </div>

      {/* Right column: the book */}
      <div style={{ ...box(444, 256, 716, 660), ...column }}>
        {ribbon("THE BOOK", 240)}
        {f.tagline && (
          <div style={{ display: "flex", marginTop: u(10), fontStyle: "italic", fontWeight: 700, color: accent, lineHeight: 1.15,
            fontSize: u(fit(f.tagline, [[55, 31], [72, 27]], 24) * Math.min(k, 1.2)) }}>{f.tagline}</div>
        )}
        <div style={{ ...column, marginTop: u(8) }}>
          {f.synopsis.split(/\n+/).filter(Boolean).map((p, i) => (
            <div key={i} style={{ display: "flex", marginBottom: u(8), fontSize: u(synopsisSize * k), lineHeight: 1.22 }}>{p}</div>
          ))}
        </div>
        {f.highlights.length > 0 && (
          <div style={{ ...column, marginTop: u(4) }}>
            {ribbon("INSIDE THE BOOK", 330)}
            {f.highlights.map((h, i) => (
              <div key={i} style={{ display: "flex", marginTop: u(8) }}>
                <svg width={u(16)} height={u(18)} viewBox="0 0 16 18" style={{ marginRight: u(12), marginTop: u(4) }}>
                  <polygon points="0,0 16,9 0,18 5,9" fill={accent} />
                </svg>
                {/* One box per text: a box per word made the full-size render time out. */}
                <div style={{ ...column, width: u(680), fontSize: u(21 * k), lineHeight: 1.18 }}>
                  {h.heading && <div style={{ display: "flex", fontWeight: 700, color: accent }}>{h.heading}</div>}
                  {h.line && <div style={{ display: "flex" }}>{h.line}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
        {review && (
          <div style={{ ...column, marginTop: u(14) }}>
            {ribbon("READER PRAISE", 300)}
            <div style={{ display: "flex", marginTop: u(8), fontStyle: "italic", fontSize: u(21 * k), lineHeight: 1.2 }}>
              {`“${review.quote}”`}
            </div>
            <div style={{ display: "flex", marginTop: u(4), fontSize: u(19), fontWeight: 700, color: accent }}>
              {`— ${review.by}`}
            </div>
          </div>
        )}
      </div>

      {/* Column divider */}
      <div style={box(423, 270, 2, 930)}>{rule(0, 930)}</div>

      {/* Author band */}
      <div style={box(444, 924, 716, 2)}>{rule(716)}</div>
      {photo && (
        <div style={{ ...box(444, 960, 200, 200), borderRadius: u(100), backgroundImage: metal, alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", width: u(188), height: u(188), borderRadius: u(94), background: pal.mid, alignItems: "center", justifyContent: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={photo.src} width={u(182)} height={u(182)} style={{ borderRadius: u(91) }} />
          </div>
        </div>
      )}
      {f.bio && (
        <div style={{ ...box(bioX, 942, 944 - bioX, 280), ...column }}>
          {ribbon("THE AUTHOR", 230, 21)}
          <div style={{ display: "flex", marginTop: u(8), fontStyle: "italic", fontSize: u(bioSize), lineHeight: 1.2 }}>{f.bio}</div>
        </div>
      )}
      {details.length > 0 && f.bio && <div style={box(952, 950, 2, 250)}>{rule(0, 250)}</div>}
      {details.length > 0 && (
        <div style={{ ...box(962, 942, 198, 280), ...column }}>
          {ribbon("BOOK DETAILS", 198, 16)}
          {details.map(([label, value]) => (
            <div key={label} style={{ ...column, marginTop: u(compact ? 2 : 4), lineHeight: compact ? 1.05 : 1.1 }}>
              <span style={{ fontSize: u(compact ? 12 : 14), fontWeight: 700, color: accent }}>{label}</span>
              <span style={{ fontSize: u(compact ? 15 : 17) }}>{value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div style={{ ...box(40, 1232, 1120, 250), ...column, alignItems: "center", justifyContent: "center" }}>
        {rule(1100)}
        <div style={{ display: "flex", alignItems: "center", width: u(1100), marginTop: u(20) }}>
          {rule("grow")}
          <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: u(24), margin: `0 ${u(16)}px`, ...gradientText(metal) }}>AUTHOR WEBSITE:</span>
          <span style={{ fontStyle: "italic", marginRight: u(16), fontSize: u(fit(f.website, [[40, 32], [55, 26]], 21)) }}>{f.website}</span>
          {rule("grow")}
        </div>
        {f.socials.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: u(22), width: u(1100) }}>
            {f.socials.map((s, i) => (
              <div key={s.network} style={{ display: "flex", alignItems: "center" }}>
                {i > 0 && <div style={{ display: "flex", margin: `0 ${u(16)}px` }}>{rule(0, 34)}</div>}
                <svg width={u(30)} height={u(30)} viewBox="0 0 24 24" style={{ marginRight: u(9) }}>
                  <path d={SOCIAL_ICONS[s.network].path} fill={WHITE} />
                </svg>
                <span style={{ fontSize: u(21), whiteSpace: "nowrap" }}>
                  {s.handle.length > handleMax ? `${s.handle.slice(0, handleMax - 1)}…` : s.handle}
                </span>
              </div>
            ))}
          </div>
        )}
        {f.mediaEmail && (
          <div style={{ display: "flex", alignItems: "center", marginTop: u(20), fontSize: u(25) }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={icons.mail} width={u(28)} height={u(28)} style={{ marginRight: u(12) }} />
            <span style={{ fontWeight: 700, color: accent, marginRight: u(10) }}>Media &amp; Review Inquiries:</span>
            <span>{f.mediaEmail}</span>
          </div>
        )}
      </div>
    </div>
  );
}
