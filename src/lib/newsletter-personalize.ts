// {{firstName}} in author newsletters. Replaced per subscriber with the first
// word of Subscriber.name. A blank name uses the fallback: "there" by default
// ("Hi {{firstName}}," → "Hi there,"), or the author's own with
// {{firstName|Reader}}. Case and spaces inside the braces don't matter.

const TOKEN = /\{\{\s*first\s*name\s*(?:\|\s*([^}]*?)\s*)?\}\}/gi;

export const DEFAULT_FIRST_NAME_FALLBACK = "there";

/** First word of a subscriber's name, or "" when there isn't a usable one. */
export function firstNameOf(name: string | null | undefined): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  // A name typed as an email address is not a name.
  if (!first || first.includes("@")) return "";
  return first.slice(0, 60);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function hasFirstNameToken(text: string): boolean {
  TOKEN.lastIndex = 0;
  return TOKEN.test(text);
}

/**
 * Replace {{firstName}} tokens. `mode: "html"` escapes the inserted name (the
 * body is HTML and the name is typed by the subscriber); "text" is for the
 * subject line, where line breaks are also removed.
 */
export function personalize(input: string, name: string | null | undefined, mode: "html" | "text"): string {
  const first = firstNameOf(name);
  return input.replace(TOKEN, (_m, fallback: string | undefined) => {
    const fb = fallback !== undefined ? fallback : DEFAULT_FIRST_NAME_FALLBACK;
    const value = first || fb;
    return mode === "html" ? escapeHtml(value) : value.replace(/[\r\n]+/g, " ");
  });
}
