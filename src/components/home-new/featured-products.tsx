"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { UiCategory, UiProduct } from "@/lib/api";
import { useCatalog } from "@/lib/catalog-data";
import { useHydrated, useShop } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ProductCard } from "@/components/product-card";
import { ProductSkeletonCard } from "@/components/section-loaders";

const AUTO_SLIDE_MS = 4200;

function visibleCount(width: number) {
  if (width < 575) return 2;
  if (width < 1024) return 3;
  return 4;
}

function productsForCategory(
  category: UiCategory,
  categories: UiCategory[],
  products: UiProduct[],
) {
  const childSlugs = new Set(
    categories
      .filter((item) => item.parentId === category.categoryId)
      .map((item) => item.slug),
  );
  return products
    .filter(
      (product) =>
        product.category === category.slug || childSlugs.has(product.category),
    )
    .sort((a, b) => {
      const aPlaceholder = a.image.includes("placeholder") ? 1 : 0;
      const bPlaceholder = b.image.includes("placeholder") ? 1 : 0;
      return aPlaceholder - bPlaceholder;
    });
}

export function HomeNewFeaturedProducts() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { categories, products, loading } = useCatalog();
  const parents = useMemo(
    () => categories.filter((category) => category.parentId == null),
    [categories],
  );
  const filters = useMemo(
    () =>
      parents.filter(
        (category) => productsForCategory(category, categories, products).length > 0,
      ),
    [parents, categories, products],
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [displayId, setDisplayId] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle");
  const [visible, setVisible] = useState(4);
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const pendingId = useRef<string | null>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const active = filters.find((category) => category.id === activeId) ?? filters[0];
  const displayCategory =
    filters.find((category) => category.id === displayId) ?? filters[0];
  const shown = useMemo(
    () =>
      displayCategory
        ? productsForCategory(displayCategory, categories, products)
        : [],
    [displayCategory, categories, products],
  );
  const maxStart = Math.max(0, shown.length - visible);
  const pageCount = maxStart + 1;
  const safePage = Math.min(page, maxStart);
  const canSlide = pageCount > 1;
  const trackCount = Math.max(shown.length, visible);

  useEffect(() => {
    function update() {
      setVisible(visibleCount(window.innerWidth));
    }
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (!displayId && filters[0]) setDisplayId(filters[0].id);
  }, [displayId, filters]);

  useEffect(() => {
    setPage(0);
  }, [displayCategory?.id, visible]);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount - 1));
  }, [pageCount]);

  useEffect(() => {
    const root = filtersRef.current;
    const selected = root?.querySelector<HTMLElement>(
      ".home-new-featured-filter.is-active",
    );
    if (!root || !selected) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    selected.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [active?.id]);

  function go(dir: -1 | 1) {
    setPage((current) => {
      const next = current + dir;
      if (next < 0) return maxStart;
      if (next > maxStart) return 0;
      return next;
    });
  }

  useEffect(() => {
    if (!canSlide || paused || phase !== "idle") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setPage((current) => (current + 1) % pageCount);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [canSlide, paused, phase, page, pageCount, displayCategory?.id]);

  function selectCategory(id: string) {
    setActiveId(id);
    const currentId = displayCategory?.id ?? null;
    if (id === currentId && phase === "idle") return;
    pendingId.current = id;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setDisplayId(id);
      setPhase("idle");
      return;
    }
    setPhase("out");
  }

  useEffect(() => {
    if (phase === "out") {
      const timer = window.setTimeout(() => {
        const nextId = pendingId.current;
        if (nextId) setDisplayId(nextId);
        setPhase("in");
      }, 300);
      return () => window.clearTimeout(timer);
    }
    if (phase === "in") {
      const timer = window.setTimeout(() => {
        if (pendingId.current && pendingId.current !== displayId) {
          setPhase("out");
          return;
        }
        setPhase("idle");
      }, 740);
      return () => window.clearTimeout(timer);
    }
  }, [phase, displayId]);

  return (
    <section
      className="home-new-featured bg-white"
      aria-labelledby="home-new-featured-heading"
    >
      <div className="mx-auto max-w-[1600px] px-[15px] py-20 sm:py-24">
        <div className="mx-auto max-w-[640px] text-center">
          <h2
            id="home-new-featured-heading"
            className="home-new-featured-title"
            style={{ fontFamily: '"Liberation Serif", serif' }}
          >
            {ar ? "منتجات مختارة" : "Featured Products"}
          </h2>
          <p className="home-new-featured-lead">
            {ar
              ? "مجموعة منتقاة من الأكثر مبيعاً. من العناية اليومية إلى السيرومات، أساسيات تجعل طقسك بسيطاً وبشرتك سعيدة."
              : "A curated edit of bestsellers. From daily cleansers to glow-boosting serums, find the essentials that make your ritual simple and your skin happy."}
          </p>
        </div>

        <div className="home-new-featured-filters" role="tablist" ref={filtersRef}>
          {loading && filters.length === 0
            ? Array.from({ length: 4 }).map((_, index) => (
                <span key={index} className="home-new-featured-filter is-skeleton" />
              ))
            : filters.map((category) => {
                const selected = active?.id === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    className={cn("home-new-featured-filter", selected && "is-active")}
                    onClick={() => selectCategory(category.id)}
                  >
                    <span className="home-new-featured-filter-media">
                      <img src={category.image} alt="" />
                    </span>
                    <span>{ar ? category.labelAr : category.label}</span>
                  </button>
                );
              })}
        </div>

        <div
          className={cn(
            "home-new-featured-stage",
            phase === "out" && "is-out",
            phase === "in" && "is-in",
          )}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
        <div className="home-new-featured-viewport">
          {loading && shown.length === 0 ? (
            <div className="home-new-featured-track">
              {Array.from({ length: visible }).map((_, index) => (
                <ProductSkeletonCard
                  key={index}
                  className="home-new-featured-card is-skeleton"
                  style={{ width: `${100 / visible}%` }}
                />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <p className="home-new-featured-empty">
              {ar ? "لا توجد منتجات في هذه الفئة بعد." : "No products in this category yet."}
            </p>
          ) : (
            <div
              className="home-new-featured-track"
              style={{
                width: `${(trackCount / visible) * 100}%`,
                transform: `translate3d(${(ar ? 1 : -1) * safePage * (100 / trackCount)}%, 0, 0)`,
              }}
            >
              {shown.map((product, index) => (
                <ProductCard
                  key={`${displayCategory?.id}-${product.slug}`}
                  product={product}
                  eyebrow={displayCategory?.label}
                  className="home-new-featured-slide-card"
                  style={{
                    width: `${100 / trackCount}%`,
                    ["--i" as string]: String(index),
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {canSlide ? (
          <div className="home-new-featured-pager">
            <button
              type="button"
              aria-label={ar ? "المنتجات السابقة" : "Previous products"}
              onClick={() => go(-1)}
              className="home-new-featured-arrow"
            >
              <ChevronLeft className="size-4 rtl:rotate-180" strokeWidth={1.6} />
            </button>
            <div className="home-new-featured-dots">
              {Array.from({ length: pageCount }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={
                    ar ? `الصفحة ${index + 1}` : `Go to product page ${index + 1}`
                  }
                  aria-current={index === safePage ? "true" : undefined}
                  className={cn(
                    "home-new-featured-dot",
                    index === safePage && "is-active",
                  )}
                  onClick={() => setPage(index)}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label={ar ? "المنتجات التالية" : "Next products"}
              onClick={() => go(1)}
              className="home-new-featured-arrow"
            >
              <ChevronRight className="size-4 rtl:rotate-180" strokeWidth={1.6} />
            </button>
          </div>
        ) : null}
        </div>
      </div>
    </section>
  );
}
