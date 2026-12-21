"use client";

import { useEffect, useState } from "react";
import { MessageSquareQuote, Star } from "lucide-react";
import { API_BASE_URL as API_BASE } from "@/lib/api";
import type { TestimonialsCmsData } from "@/types/homeCms";

interface TestimonialItem {
  id: string;
  source: "GOOGLE_GBP" | "MANUAL";
  author_name: string;
  author_avatar_url?: string | null;
  author_subtitle?: string | null;
  rating: number;
  amenity_tag: string;
  quote: string;
  is_featured: boolean;
}

// defaults; the admin can replace them (Home page > Reviews)
const PHOTO: Record<string, string> = {
  turf: "/images/TURF.webp",
  pool: "/images/swiiming pool.webp",
  "co-working": "/images/co working space.webp",
  banquet: "/images/Banqurt hall.webp",
  cafe: "/images/cafe.webp",
};

const TILT = [-1.4, 0.9, -0.6, 1.3, 0];
const initials = (n: string) => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function Marquee({
  children,
  seconds,
  reverse,
  className = "",
}: {
  children: React.ReactNode;
  seconds: number;
  reverse?: boolean;
  className?: string;
}) {
  return (
    <div className={`group overflow-hidden ${className}`}>
      <div
        className="flex w-max motion-reduce:!animate-none group-hover:[animation-play-state:paused]"
        style={{ animation: `${reverse ? "tsR" : "tsL"} ${seconds}s linear infinite` }}
      >
        {children}
        {children}
      </div>
    </div>
  );
}

export default function TestimonialsSection() {
  const [reviews, setReviews] = useState<TestimonialItem[]>([]);
  const [mode, setMode] = useState<string>("BOTH_HYBRID");
  const [googleRating, setGoogleRating] = useState<number>(4.9);
  const [googleCount, setGoogleCount] = useState<number>(142);
  const [loading, setLoading] = useState<boolean>(true);
  const [cms, setCms] = useState<Partial<TestimonialsCmsData>>({});

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/cms/global`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => active && d?.sections?.testimonials_section && setCms(d.sections.testimonials_section))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/testimonials`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        if (data.mode) setMode(data.mode);
        if (typeof data.googleRating === "number") setGoogleRating(data.googleRating);
        if (typeof data.googleReviewCount === "number") setGoogleCount(data.googleReviewCount);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = reviews;

  // repeat short lists so one loop is always wider than the screen
  const set = filtered.length
    ? Array.from({ length: Math.max(1, Math.ceil(7 / filtered.length)) }, () => filtered).flat()
    : [];

  const showGoogleHeader = mode === "GOOGLE_ONLY" || mode === "BOTH_HYBRID";
  const words = cms.marqueeWords?.length ? cms.marqueeWords : ["TURF", "POOL", "CO-WORKING", "BANQUET", "CAFE"];
  const photos = { ...PHOTO, ...(cms.photos ?? {}) };
  const wordRow = words.map((w) => (
    <span key={w} className="px-8 text-[clamp(5rem,13vw,11rem)] font-black leading-none tracking-tight">
      {w}
      <span className="px-8 text-[#F5C724]/40">✦</span>
    </span>
  ));

  return (
    <section
      id="testimonials"
      className="relative overflow-hidden border-t border-[#F5C724]/15 bg-gradient-to-b from-[#0b1b14] via-[#0e2419] to-[#0b1b14] flex min-h-[100svh] flex-col justify-center pb-8 pt-28 sm:pt-32"
    >
      <style>{`
        @keyframes tsL{to{transform:translateX(-50%)}}
        @keyframes tsR{from{transform:translateX(-50%)}to{transform:translateX(0)}}
      `}</style>

      {/* giant looping amenity words behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
        <Marquee seconds={70} className="absolute inset-x-0 top-[38%]">
          <div
            className="flex font-sans text-transparent"
            style={{ WebkitTextStroke: "1.5px rgba(245,199,36,.16)" }}
          >
            {wordRow}
          </div>
        </Marquee>
        <Marquee seconds={90} reverse className="absolute inset-x-0 bottom-[14%]">
          <div className="flex font-sans text-[#F5C724]/[0.05]">{wordRow}</div>
        </Marquee>
      </div>

      {/* header */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-sans text-4xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {cms.headingLine1 || "Voices of Our"}
            <span
              className="block text-transparent"
              style={{ WebkitTextStroke: "2px #F5C724" }}
            >
              {cms.headingLine2 || "Community"}
            </span>
          </h2>

          {showGoogleHeader && (
            <div className="relative flex items-stretch overflow-hidden rounded-2xl border border-[#F5C724]/45 bg-[#0f2a1f] shadow-[0_18px_40px_rgba(0,0,0,.4)]">
              <span className="absolute -top-2.5 left-[5.9rem] h-5 w-5 rounded-full bg-[#0b1b14]" />
              <span className="absolute -bottom-2.5 left-[5.9rem] h-5 w-5 rounded-full bg-[#0b1b14]" />
              <div className="flex w-[6.9rem] flex-col items-center justify-center bg-[#F5C724] px-3 py-3 text-[#081116]">
                <span className="text-4xl font-black leading-none tabular-nums">{googleRating.toFixed(1)}</span>
                <span className="mt-1 text-[10px] font-black uppercase tracking-widest">out of 5</span>
              </div>
              <div className="flex flex-col justify-center gap-1.5 border-l-2 border-dashed border-[#F5C724]/45 px-5 py-3">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, k) => (
                    <Star
                      key={k}
                      className={`h-4 w-4 ${k < Math.round(googleRating) ? "fill-[#F5C724] text-[#F5C724]" : "text-[#F5C724]/30"}`}
                    />
                  ))}
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#d4e0da]">
                  {googleCount} Google reviews
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* looping member passes */}
      <div className="relative z-10 mt-2">
        {loading ? (
          <div className="mx-auto h-[360px] max-w-7xl animate-pulse rounded-3xl border border-[#F5C724]/15 bg-[#17362A]/60" />
        ) : set.length === 0 ? (
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="rounded-3xl border border-[#F5C724]/15 bg-[#17362A]/60 p-10 text-center text-sm text-[#B5C7BF]">
              <MessageSquareQuote className="mx-auto mb-2 h-8 w-8 text-[#F5C724]/50" />
              No reviews found for this filter.
            </div>
          </div>
        ) : (
          <Marquee
            seconds={set.length * 8}
            className="py-6 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]"
          >
            <div className="flex gap-7 pr-7">
              {set.map((r, i) => {
                const tag = r.amenity_tag.toLowerCase();
                const photo = photos[tag];
                const tilt = TILT[i % TILT.length];
                return (
                  <article
                    key={`${r.id}-${i}`}
                    className="relative flex h-[360px] w-[320px] shrink-0 flex-col overflow-hidden rounded-[1.4rem] border border-[#F5C724]/30 bg-[#0f2a1f] shadow-[0_24px_50px_rgba(0,0,0,.45)] transition duration-300 hover:!-translate-y-3 hover:!rotate-0 hover:border-[#F5C724]/80 hover:shadow-[0_30px_70px_rgba(245,199,36,.2)] sm:w-[350px]"
                    style={{ transform: `translateY(${i % 2 ? 22 : 0}px) rotate(${tilt}deg)` }}
                  >
                    {/* photo stub */}
                    <div className="relative h-[105px] shrink-0 bg-[#17362A]">
                      {photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover opacity-80"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0f2a1f] via-[#0f2a1f]/30 to-transparent" />
                      <span className="absolute left-4 top-3 rounded-md bg-[#F5C724] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#081116]">
                        {r.amenity_tag}
                      </span>
                      <span className="absolute right-4 top-3 font-mono text-[10px] tracking-widest text-white/70">
                        {r.source === "GOOGLE_GBP" ? "GOOGLE · " : "PASS · "}
                        {String((i % filtered.length) + 1).padStart(3, "0")}
                      </span>
                    </div>

                    {/* perforation */}
                    <div className="relative h-0 shrink-0 border-t-2 border-dashed border-[#F5C724]/35">
                      <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#0b1b14]" />
                      <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#0b1b14]" />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex gap-0.5">
                        {Array.from({ length: r.rating }).map((_, k) => (
                          <Star key={k} className="h-3.5 w-3.5 fill-[#F5C724] text-[#F5C724]" />
                        ))}
                      </div>
                      <p className="mt-3 line-clamp-5 font-editorial text-[1.05rem] italic leading-snug text-[#F7F4EB]">
                        &ldquo;{r.quote}&rdquo;
                      </p>
                      <div className="mt-auto flex items-center gap-3 pt-4">
                        {r.author_avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.author_avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#F5C724] to-[#c99a0b] text-xs font-black text-[#081116]">
                            {initials(r.author_name)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-white">{r.author_name}</div>
                          {r.author_subtitle && (
                            <div className="truncate text-[11px] text-[#B5C7BF]">{r.author_subtitle}</div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* barcode strip */}
                    <div
                      aria-hidden="true"
                      className="h-5 shrink-0 opacity-40"
                      style={{
                        background:
                          "repeating-linear-gradient(90deg,#F5C724 0 2px,transparent 2px 5px,#F5C724 5px 6px,transparent 6px 11px,#F5C724 11px 14px,transparent 14px 17px)",
                      }}
                    />
                  </article>
                );
              })}
            </div>
          </Marquee>
        )}
      </div>

      {/* gold tape running the other way */}
      <div className="relative z-10 mt-4 -rotate-1 overflow-hidden bg-[#F5C724] py-3 shadow-[0_0_60px_rgba(245,199,36,.25)]">
        <Marquee seconds={40} reverse>
          <div className="flex whitespace-nowrap text-sm font-black uppercase tracking-[0.25em] text-[#081116]">
            {Array.from({ length: 4 }, (_, k) => (
              <span key={k} className="px-6">
                ★ {googleRating.toFixed(1)} rated &nbsp;✦&nbsp; {googleCount} Google reviews &nbsp;✦&nbsp; Turf · Pool ·
                Co-Working · Banquet · Cafe &nbsp;✦&nbsp; Nellai&apos;s own club
              </span>
            ))}
          </div>
        </Marquee>
      </div>
    </section>
  );
}
