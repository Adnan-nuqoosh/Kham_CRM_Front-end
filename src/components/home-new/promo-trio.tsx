"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { HomeNewFeaturedBrands } from "@/components/home-new/featured-brands";
import { LeafMark } from "@/components/logo";
import { useHydrated, useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

export function HomeNewPromoTrio() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const gridRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = gridRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.22, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="home-new-promo bg-[#F6F3EE]">
      <div className="mx-auto max-w-[1600px] px-[15px] pt-24 lg:pt-32">
        <div
          ref={gridRef}
          className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:grid-rows-2 lg:gap-5"
        >
          <Link
            href="/ritual"
            className={cn(
              "home-new-promo-card is-from-left group relative min-h-[420px] overflow-hidden rounded-[22px] bg-[#44583D] text-white lg:row-span-2 lg:min-h-[580px]",
              inView && "is-in",
            )}
          >
            <img
              src="/images/hammam.jpg"
              alt=""
              className="absolute inset-0 size-full object-cover opacity-55 transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1c1812]/80 via-[#1c1812]/25 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-6 sm:p-8">
              <LeafMark className="mb-3 text-white/85" />
              <h2
                className="text-[32px] leading-[1.1] sm:text-[40px]"
                style={{ fontFamily: '"Liberation Serif", serif' }}
              >
                {ar ? "اعثر على طقسك" : "Find Your Ritual"}
              </h2>
              <p className="mt-2 text-sm text-white/80">
                {ar ? "ابدأ الطقس" : "Start the ritual"}
              </p>
              <span className="mt-5 inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em]">
                {ar ? "ابدئي" : "Begin"}
                <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={1.6} />
              </span>
            </div>
          </Link>

          <Link
            href="/rituals"
            className={cn(
              "home-new-promo-card is-from-right group relative min-h-[240px] overflow-hidden rounded-[22px] bg-[#F3E6D4] lg:min-h-0",
              inView && "is-in",
            )}
          >
            <img
              src="/images/ritual-woman.jpg"
              alt=""
              className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#F6F3EE] via-[#F6F3EE]/55 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-6 sm:p-7">
              <h2
                className="text-[26px] leading-[1.15] text-[#44583D] sm:text-[30px]"
                style={{ fontFamily: '"Liberation Serif", serif' }}
              >
                {ar ? "تجربة الحمّام" : "The Hammam Experience"}
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[#44583D]/75">
                {ar
                  ? "استكشفي الطقوس التقليدية بمنتجات عصرية."
                  : "Explore traditional rituals with modern products."}
              </p>
              <span className="mt-4 inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-[#44583D]">
                {ar ? "اعرف المزيد" : "Learn more"}
                <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={1.6} />
              </span>
            </div>
          </Link>

          <Link
            href="/ingredients"
            className={cn(
              "home-new-promo-card is-from-right is-delayed group relative min-h-[240px] overflow-hidden rounded-[22px] bg-[#EFE4D4] lg:min-h-0",
              inView && "is-in",
            )}
          >
            <img
              src="/images/ingredient-argan.jpg"
              alt=""
              className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#F6F3EE] via-[#F6F3EE]/50 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-6 sm:p-7">
              <h2
                className="text-[26px] leading-[1.15] text-[#44583D] sm:text-[30px]"
                style={{ fontFamily: '"Liberation Serif", serif' }}
              >
                {ar ? "تسوق حسب المكوّن" : "Shop by Ingredient"}
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[#44583D]/75">
                {ar
                  ? "زيوت وطين ونباتات تشكّل كل تركيبة."
                  : "Oils, clays, and botanicals behind every formula."}
              </p>
              <span className="mt-4 inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-[#44583D]">
                {ar ? "استكشف" : "Explore"}
                <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={1.6} />
              </span>
            </div>
          </Link>
        </div>
      </div>
      <HomeNewFeaturedBrands />
    </section>
  );
}
