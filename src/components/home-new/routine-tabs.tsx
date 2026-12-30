"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCatalog } from "@/lib/catalog-data";
import {
  homepageRoutineCategories,
  homepageSection,
  useHomepageCms,
} from "@/lib/homepage-cms";
import { useHydrated, useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

const ROUTINE_CATEGORY_SLUGS = ["skincare", "bodycare", "haircare", "hammam"];

export function HomeNewRoutineTabs() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { categories, products, loading } = useCatalog();
  const { sections } = useHomepageCms();
  const routineSection = homepageSection(sections, "build_your_routine");
  const parents = useMemo(() => {
    const cmsCategories = homepageRoutineCategories(routineSection);
    if (cmsCategories.length > 0) {
      return cmsCategories
        .map((cms) => {
          const match = categories.find(
            (category) =>
              category.categoryId === cms.id || category.slug === cms.slug,
          );
          if (match) {
            return {
              ...match,
              label: cms.name_en || cms.name || match.label,
              labelAr: cms.name_ar || match.labelAr,
              image: cms.image_url || match.image,
            };
          }
          return {
            id: cms.slug,
            categoryId: cms.id,
            slug: cms.slug,
            label: cms.name_en || cms.name,
            labelAr: cms.name_ar || cms.name,
            description: "",
            descriptionAr: "",
            image: cms.image_url || "/images/products/night-cream.jpg",
            parentId: null,
          };
        })
        .filter((category) => category.slug);
    }
    return ROUTINE_CATEGORY_SLUGS.map((slug) =>
      categories.find(
        (category) => category.parentId == null && category.slug === slug,
      ),
    ).filter((category) => category != null);
  }, [categories, routineSection]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [media, setMedia] = useState<{
    base: { id: string; src: string; alt: string } | null;
    reveal: { id: string; src: string; alt: string } | null;
  }>({ base: null, reveal: null });
  const active = parents.find((category) => category.id === activeId) ?? parents[0];
  const routineTitle = routineSection
    ? ar
      ? routineSection.title_ar || routineSection.title
      : routineSection.title_en || routineSection.title
    : ar
      ? "ابنِ روتينك"
      : "Build your routine";
  const routineLead =
    (ar
      ? routineSection?.subtitle_ar || routineSection?.subtitle
      : routineSection?.subtitle_en || routineSection?.subtitle
    )?.trim() ||
    (ar
      ? "ابدئي بالأساسيات. طقسك يبدأ من هنا."
      : "Start with the basics. Your glow begins here.");

  const categoryProducts = useMemo(() => {
    if (!active) return [];
    const childSlugs = new Set(
      categories
        .filter((category) => category.parentId === active.categoryId)
        .map((category) => category.slug),
    );
    return products
      .filter(
        (product) =>
          product.category === active.slug || childSlugs.has(product.category),
      )
      .sort((a, b) => {
        const aPlaceholder = a.image.includes("placeholder") ? 1 : 0;
        const bPlaceholder = b.image.includes("placeholder") ? 1 : 0;
        return aPlaceholder - bPlaceholder;
      })
      .slice(0, 3);
  }, [active, categories, products]);

  function selectCategory(id: string) {
    setActiveId(id);
  }

  useEffect(() => {
    if (!active?.image) return;
    const next = {
      id: active.id,
      src: active.image,
      alt: ar ? active.labelAr : active.label,
    };
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMedia((prev) => {
      if (!prev.base || reduceMotion) return { base: next, reveal: null };
      const currentId = prev.reveal?.id ?? prev.base.id;
      if (currentId === next.id) return prev;
      return {
        base: prev.reveal ?? prev.base,
        reveal: next,
      };
    });
  }, [active, ar]);

  function finishReveal(id: string) {
    setMedia((prev) =>
      prev.reveal?.id === id ? { base: prev.reveal, reveal: null } : prev,
    );
  }

  return (
    <section className="home-new-routine" aria-labelledby="home-new-routine-heading">
      <div className="home-new-routine-grid">
        <div className="home-new-routine-panel">
          <h2
            id="home-new-routine-heading"
            className="home-new-routine-title"
            style={{ fontFamily: '"Liberation Serif", serif' }}
          >
            {routineTitle}
          </h2>
          <p className="home-new-routine-lead">{routineLead}</p>

          <div className="home-new-routine-products">
            {loading && categoryProducts.length === 0
              ? Array.from({ length: 3 }).map((_, index) => (
                  <span key={index} className="home-new-routine-thumb is-skeleton" />
                ))
              : categoryProducts.map((product, index) => (
                  <Link
                    key={`${active?.id}-${product.slug}`}
                    href={`/product/${product.slug}`}
                    className="home-new-routine-thumb is-in"
                    style={{ animationDelay: `${index * 90}ms` }}
                    title={ar ? product.nameAr : product.name}
                  >
                    <img src={product.image} alt={ar ? product.nameAr : product.name} />
                  </Link>
                ))}
          </div>

          <div className="home-new-routine-tabs" role="tablist">
            {parents.map((category, index) => {
              const selected = active?.id === category.id;
              return (
                <div
                  key={category.id}
                  className={cn("home-new-routine-tab", selected && "is-active")}
                  onMouseEnter={() => selectCategory(category.id)}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    className="home-new-routine-tab-main"
                    onFocus={() => selectCategory(category.id)}
                    onClick={() => selectCategory(category.id)}
                  >
                    <span className="home-new-routine-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="home-new-routine-label">
                      {ar ? category.labelAr : category.label}
                    </span>
                  </button>
                  <Link
                    href={`/shop?category=${category.id}`}
                    className="home-new-routine-go"
                    aria-label={
                      ar
                        ? `تسوق ${category.labelAr}`
                        : `Shop ${category.label}`
                    }
                  >
                    <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={1.8} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        <div className="home-new-routine-media">
          {media.base ? (
            <div className="home-new-routine-media-layer is-base">
              <img src={media.base.src} alt={media.reveal ? "" : media.base.alt} />
            </div>
          ) : (
            <span className="home-new-routine-media-fallback" />
          )}
          {media.reveal ? (
            <div
              key={media.reveal.id}
              className="home-new-routine-media-layer is-reveal"
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) {
                  finishReveal(media.reveal!.id);
                }
              }}
            >
              <img src={media.reveal.src} alt={media.reveal.alt} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
