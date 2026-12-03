import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { sanitize } from "@/lib/sanitize";
import { FOUNDERS_INDEX_MIN, getListedFounders } from "@/lib/founding-members";

export const revalidate = 300;

const PLATFORM_DOMAIN = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN ?? "authorloft.com";
const TITLE = "AuthorLoft Founding Members";
const DESCRIPTION =
  "The first authors to build their sites on AuthorLoft. Visit their sites and read what they say about the platform.";

export async function generateMetadata(): Promise<Metadata> {
  const founders = await getListedFounders(PLATFORM_DOMAIN);
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/founding-members" },
    // A thin page helps nobody in search: index it only once enough founders have opted in.
    robots: founders.length >= FOUNDERS_INDEX_MIN ? undefined : { index: false, follow: true },
  };
}

function formatSince(d: Date | null): string | null {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default async function FoundingMembersPage() {
  const founders = await getListedFounders(PLATFORM_DOMAIN);

  return (
    <div className="min-h-screen bg-[#16233d]">
      <MarketingNav />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#d6a94a] mb-3">Founding Members</p>
        <h1 className="font-serif italic text-4xl sm:text-5xl font-normal text-[#f3ecdb] leading-tight mb-4">
          The first authors on AuthorLoft
        </h1>
        <p className="text-[#c7cede] max-w-2xl mb-10">
          These authors joined early and helped shape the platform. Each one chose to be listed here.
        </p>

        {founders.length === 0 ? (
          <p className="text-[#93a0bc] mb-12">
            Our founding members are setting up their sites. Check back soon.
          </p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 mb-12">
            {founders.map((f) => {
              const since = formatSince(f.since);
              return (
                <li
                  key={f.id}
                  className="flex flex-col rounded-[18px] border border-[rgba(214,169,74,0.18)] bg-[#1c2b49] overflow-hidden"
                >
                  <div className="flex gap-4 p-5">
                    {f.imageUrl && (
                      <div className="relative shrink-0" style={{ width: f.isCover ? 72 : 88, height: f.isCover ? 108 : 88 }}>
                        <Image
                          src={f.imageUrl}
                          alt={f.isCover ? `Book cover by ${f.name}` : f.name}
                          fill
                          sizes="96px"
                          className={f.isCover ? "object-contain" : "object-cover rounded-full"}
                          style={f.isCover ? undefined : { objectPosition: "center 15%" }}
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-serif italic text-xl text-[#f3ecdb] leading-snug">{f.name}</p>
                      {since && (
                        <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#d6a94a] mt-1">
                          Founding member since {since}
                        </p>
                      )}
                      {f.tagline && <p className="text-sm text-[#93a0bc] mt-2 line-clamp-3">{f.tagline}</p>}
                    </div>
                  </div>

                  {f.quote && (
                    <blockquote className="mx-5 mb-4 border-l-2 border-[#d6a94a] pl-4 text-[#c7cede] text-sm">
                      <div
                        className="rich-content rich-content-invert"
                        dangerouslySetInnerHTML={{ __html: sanitize(f.quote) }}
                      />
                    </blockquote>
                  )}

                  <a
                    href={f.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto px-5 py-3 border-t border-[rgba(214,169,74,0.18)] text-xs font-mono uppercase tracking-[0.1em] text-[#d6a94a] hover:bg-[rgba(214,169,74,0.06)]"
                  >
                    Visit site →
                  </a>
                </li>
              );
            })}
          </ul>
        )}

        <section className="flex flex-wrap gap-4">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-[#d6a94a] text-[#16233d] font-semibold px-6 py-3 rounded-[6px] hover:bg-[#e2bc6e] transition-colors"
          >
            Start your site →
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center gap-2 border border-[rgba(214,169,74,0.4)] text-[#f3ecdb] px-6 py-3 rounded-[6px] hover:border-[#d6a94a] transition-colors"
          >
            About AuthorLoft
          </Link>
        </section>
      </main>
    </div>
  );
}
