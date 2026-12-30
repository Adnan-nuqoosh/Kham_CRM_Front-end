"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  homepageHeroSlides,
  homepageSection,
  useHomepageCms,
} from "@/lib/homepage-cms";
import { useHydrated, useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

const SLIDE_MS = 7000;
const BG_MS = 620;
const EXIT_MS = 200;
const ARROW_HOT_MS = 280;

type HeroSlide = {
  image: string;
  kicker?: string;
  kickerAr?: string;
  title: string;
  titleAr: string;
  line?: string;
  lineAr?: string;
  sub: string;
  subAr: string;
  cta: string;
  ctaAr: string;
  href: string;
};

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    image: "/images/first-slide-img.jpeg",
    kicker: "KHAM Cairo",
    kickerAr: "خام القاهرة",
    title: "Natural beauty.",
    titleAr: "جمال طبيعي.",
    line: "Timeless rituals.",
    lineAr: "طقوس خالدة.",
    sub: "A curated marketplace of authentic beauty and wellness from Egypt, Morocco and beyond.",
    subAr: "سوق مختارة للجمال والعافية من مصر والمغرب والعالم.",
    cta: "Shop the collection",
    ctaAr: "تسوق المجموعة",
    href: "/shop",
  },
  {
    image: "/images/hari-slide-img.jpeg",
    title: "Hair Rituals",
    titleAr: "طقوس الشعر",
    line: "Texture and Finish",
    lineAr: "الملمس واللمسة",
    sub: "Oils and masks chosen for softness, shine, and a calm scalp.",
    subAr: "زيوت وأقنعة مختارة للنعومة واللمعان وراحة فروة الرأس.",
    cta: "Shop Now",
    ctaAr: "تسوق الآن",
    href: "/shop",
  },
  {
    image: "/images/hero.jpg",
    title: "The Cairo Edit",
    titleAr: "مختارات القاهرة",
    line: "Take-home Care",
    lineAr: "عناية للمنزل",
    sub: "Spa formulas for the products customers take home.",
    subAr: "تركيبات السبا للمنتجات التي يأخذها العملاء إلى المنزل.",
    cta: "Shop Now",
    ctaAr: "تسوق الآن",
    href: "/shop",
  },
];

function splitHeading(heading: string): { title: string; line?: string } {
  const parts = heading
    .split(/\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length > 1) {
    return { title: parts[0], line: parts.slice(1).join(" ") };
  }
  const sentence = heading.match(/^(.+?[.!?؟])\s+(.+)$/);
  if (sentence) return { title: sentence[1], line: sentence[2] };
  return { title: heading };
}

function ArrowIcon({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {dir === "prev" ? (
        <>
          <path d="M19 12H5" />
          <path d="M11 6 5 12l6 6" />
        </>
      ) : (
        <>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </>
      )}
    </svg>
  );
}

function HeroCta({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const className =
    "kham-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold";
  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function HeroCopy({
  slide,
  ar,
  state,
  delayed,
}: {
  slide: HeroSlide;
  ar: boolean;
  state: "in" | "out";
  delayed?: boolean;
}) {
  const line = ar ? slide.lineAr : slide.line;
  return (
    <div
      className={cn(
        "home-new-hero-copy",
        state === "in" ? "is-in" : "is-out",
        delayed && "is-delayed",
      )}
    >
      {slide.kicker ? (
        <div className="home-new-hero-mask">
          <p className="home-new-hero-copy-item text-[11px] uppercase tracking-[0.28em] text-white/80">
            {ar ? slide.kickerAr : slide.kicker}
          </p>
        </div>
      ) : null}
      <div className={cn("home-new-hero-mask", slide.kicker && "mt-4")}>
        <h1
          className="home-new-hero-copy-item max-w-xl text-[40px] leading-[1.08] text-white sm:text-5xl lg:text-[56px]"
          style={{ fontFamily: '"Liberation Serif", serif' }}
        >
          {ar ? slide.titleAr : slide.title}
          {line ? <span className="mt-1 block">{line}</span> : null}
        </h1>
      </div>
      {(ar ? slide.subAr : slide.sub) ? (
        <div className="home-new-hero-mask mt-4">
          <p className="home-new-hero-copy-item max-w-md text-[15px] leading-relaxed text-white/90 sm:text-base">
            {ar ? slide.subAr : slide.sub}
          </p>
        </div>
      ) : null}
      <div className="home-new-hero-mask mt-7">
        <div className="home-new-hero-copy-item flex flex-wrap gap-3">
          <HeroCta href={slide.href}>
            {ar ? slide.ctaAr : slide.cta}
            <ArrowUpRight className="size-4" strokeWidth={1.8} />
          </HeroCta>
        </div>
      </div>
    </div>
  );
}

export function HomeNewHero() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { sections } = useHomepageCms();
  const slides = useMemo(() => {
    const cmsSlides = homepageHeroSlides(homepageSection(sections, "hero"));
    if (cmsSlides.length === 0) return FALLBACK_SLIDES;
    return cmsSlides.map((slide) => {
      const headingEn = slide.heading_en || slide.heading || "";
      const headingAr = slide.heading_ar || headingEn;
      const en = splitHeading(headingEn);
      const arHeading = splitHeading(headingAr);
      return {
        image: slide.background_image_url || "/images/hero.jpg",
        title: en.title,
        titleAr: arHeading.title,
        line: en.line,
        lineAr: arHeading.line,
        sub: slide.subheading_en || slide.subheading || "",
        subAr: slide.subheading_ar || slide.subheading_en || slide.subheading || "",
        cta: slide.button_text_en || slide.button_text || "Shop Now",
        ctaAr: slide.button_text_ar || slide.button_text_en || slide.button_text || "تسوق الآن",
        href: slide.button_url || "/shop",
      } satisfies HeroSlide;
    });
  }, [sections]);

  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [copyLeaving, setCopyLeaving] = useState<number | null>(null);
  const [copyKey, setCopyKey] = useState(0);
  const [hotArrow, setHotArrow] = useState<"prev" | "next" | null>(null);
  const timers = useRef<number[]>([]);
  const indexRef = useRef(0);
  const slidesRef = useRef(slides);
  const safeIndex = index < slides.length ? index : 0;

  useEffect(() => {
    indexRef.current = safeIndex;
    slidesRef.current = slides;
  }, [safeIndex, slides]);

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  function goTo(next: number, fromClick = false, arrow?: "prev" | "next") {
    const current = indexRef.current;
    if (next === current) return;
    clearTimers();
    if (fromClick && arrow) {
      setHotArrow(arrow);
      timers.current.push(
        window.setTimeout(() => setHotArrow(null), ARROW_HOT_MS),
      );
    } else {
      setHotArrow(null);
    }
    setLeaving(current);
    setCopyLeaving(current);
    setIndex(next);
    setCopyKey((key) => key + 1);
    timers.current.push(
      window.setTimeout(() => setCopyLeaving(null), EXIT_MS),
      window.setTimeout(() => setLeaving(null), BG_MS),
    );
  }

  function go(step: 1 | -1, fromClick = false) {
    const count = slidesRef.current.length;
    if (count < 2) return;
    const current = indexRef.current;
    const next = (current + step + count) % count;
    goTo(next, fromClick, step === 1 ? "next" : "prev");
  }

  useEffect(() => {
    if (slides.length < 2) return;
    const id = window.setTimeout(() => go(1), SLIDE_MS);
    return () => window.clearTimeout(id);
    // Autoplay uses refs so the latest slide count and index stay current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, slides.length]);

  useEffect(() => () => clearTimers(), []);

  const current = slides[safeIndex] ?? slides[0];
  if (!current) return null;

  return (
    <section className="relative min-h-dvh overflow-hidden bg-[#D7C1AA]">
      {slides.map((item, i) => {
        const isActive = i === safeIndex;
        const isLeaving = i === leaving;
        return (
          <div
            key={`${item.image}-${i}`}
            className={cn(
              "home-new-hero-slide",
              isActive && "is-active",
              isActive && leaving !== null && "is-entering",
              isLeaving && "is-leaving",
            )}
          >
            <img src={item.image} alt="" className="home-new-hero-media" />
          </div>
        );
      })}

      <div className="absolute inset-0 z-[4] bg-[linear-gradient(to_top_right,rgba(28,18,12,0.62)_0%,rgba(28,18,12,0.28)_34%,rgba(28,18,12,0.06)_62%,transparent_78%)]" />
      <div className="absolute inset-0 z-[4] bg-gradient-to-b from-black/25 via-transparent to-black/20" />

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[1600px] flex-col justify-end px-5 pb-12 pt-36 sm:px-8 lg:px-10">
        <div className="relative max-w-xl">
          {copyLeaving !== null && slides[copyLeaving] ? (
            <div className="absolute inset-x-0 bottom-0">
              <HeroCopy slide={slides[copyLeaving]} ar={ar} state="out" />
            </div>
          ) : null}
          <HeroCopy
            key={copyKey}
            slide={current}
            ar={ar}
            state="in"
            delayed={copyKey > 0}
          />
        </div>
      </div>

      {slides.length > 1 ? (
        <div className="absolute bottom-8 end-5 z-10 flex items-center gap-2.5 text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] sm:end-8">
          <button
            type="button"
            onClick={() => go(-1, true)}
            aria-label="Previous slide"
            data-dir="prev"
            className={cn(
              "home-new-hero-arrow grid size-9 place-items-center text-[#d7c1aa] transition duration-200 hover:-translate-x-0.5 hover:text-[#d7c1aa] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#d7c1aa]",
              hotArrow === "prev" && "is-hot",
            )}
          >
            <ArrowIcon dir="prev" />
          </button>
          <div className="flex items-center gap-1.5">
            {slides.map((slide, i) =>
              i === safeIndex ? (
                <div
                  key={`${slide.image}-${i}`}
                  className="relative h-[4px] w-[50px] overflow-hidden rounded-full bg-white/30"
                  aria-hidden
                >
                  <span
                    key={safeIndex}
                    className="home-new-hero-progress absolute inset-y-0 start-0 w-full rounded-full bg-white"
                  />
                </div>
              ) : (
                <button
                  key={`${slide.image}-${i}`}
                  type="button"
                  onClick={() => goTo(i, true)}
                  aria-label={`Go to slide ${i + 1}`}
                  className="size-1.5 rounded-full bg-white/50 transition hover:bg-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white/80"
                />
              ),
            )}
          </div>
          <button
            type="button"
            onClick={() => go(1, true)}
            aria-label="Next slide"
            data-dir="next"
            className={cn(
              "home-new-hero-arrow grid size-9 place-items-center text-[#d7c1aa] transition duration-200 hover:translate-x-0.5 hover:text-[#d7c1aa] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#d7c1aa]",
              hotArrow === "next" && "is-hot",
            )}
          >
            <ArrowIcon dir="next" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
