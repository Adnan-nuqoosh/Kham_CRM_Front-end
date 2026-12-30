"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCatalog } from "@/lib/catalog-data";
import { useHydrated, useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

const DESKTOP_VISIBLE = 5;

function visibleCount(width: number) {
  if (width < 640) return 3;
  return DESKTOP_VISIBLE;
}

export function HomeNewCategoryCarousel() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { categories, loading } = useCatalog();
  const parents = useMemo(
    () => categories.filter((c) => c.parentId == null),
    [categories],
  );
  const [visible, setVisible] = useState(DESKTOP_VISIBLE);
  const [start, setStart] = useState(0);

  useEffect(() => {
    function update() {
      setVisible(visibleCount(window.innerWidth));
    }
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const maxStart = Math.max(0, parents.length - visible);
  const safeStart = Math.min(start, maxStart);
  const centerIndex = safeStart + Math.floor(Math.min(visible, parents.length) / 2);
  const canPrev = safeStart > 0;
  const canNext = safeStart < maxStart;

  useEffect(() => {
    setStart((current) => Math.min(current, maxStart));
  }, [maxStart]);

  function go(dir: -1 | 1) {
    setStart((current) => Math.min(maxStart, Math.max(0, current + dir)));
  }

  return (
    <section className="home-new-cats bg-white">
      <div className="mx-auto max-w-[1600px] px-[15px] py-16 sm:py-20">
        <div className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
          <h2
            className="text-[28px] leading-none text-[#44583D] sm:text-[36px]"
            style={{ fontFamily: '"Liberation Serif", serif' }}
          >
            {ar ? "تسوق حسب الفئة" : "Shop By Category"}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={ar ? "الفئات السابقة" : "Previous categories"}
              disabled={!canPrev}
              onClick={() => go(-1)}
              className="home-new-cats-arrow"
            >
              <ChevronLeft className="size-4 rtl:rotate-180" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              aria-label={ar ? "الفئات التالية" : "Next categories"}
              disabled={!canNext}
              onClick={() => go(1)}
              className="home-new-cats-arrow"
            >
              <ChevronRight className="size-4 rtl:rotate-180" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="home-new-cats-viewport">
          {loading && parents.length === 0 ? (
            <div className="flex justify-between gap-4 py-8">
              {Array.from({ length: visible }).map((_, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-3">
                  <span className="kham-shimmer size-[112px] rounded-full sm:size-[156px] lg:size-[172px]" />
                  <span className="kham-shimmer h-3 w-16 rounded" />
                </div>
              ))}
            </div>
          ) : (
            <div
              className="home-new-cats-track"
              style={{
                width: `${(Math.max(parents.length, visible) / visible) * 100}%`,
                transform: `translate3d(${(ar ? 1 : -1) * safeStart * (100 / Math.max(parents.length, visible))}%, 0, 0)`,
              }}
            >
              {parents.map((category, index) => {
                const isCenter = index === centerIndex;
                return (
                  <Link
                    key={category.id}
                    href={`/shop?category=${category.id}`}
                    className={cn("home-new-cats-item", isCenter && "is-center")}
                    style={{ width: `${100 / Math.max(parents.length, visible)}%` }}
                  >
                    <span className="home-new-cats-tile">
                      <span className="home-new-cats-media">
                        <img src={category.image} alt="" />
                      </span>
                      <span className="home-new-cats-label">
                        {ar ? category.labelAr : category.label}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
