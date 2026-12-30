"use client";

import { useEffect, useState } from "react";
import { mediaUrl, storeApi } from "@/lib/api";
import type {
  StorefrontHomepageHeroSlide,
  StorefrontHomepageRoutineCategory,
  StorefrontHomepageSection,
} from "@/lib/api/types";
import { useShop } from "@/lib/store";

const homepageRequests = new Map<string, Promise<StorefrontHomepageSection[]>>();

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function homepageSection(
  sections: StorefrontHomepageSection[],
  type: string,
): StorefrontHomepageSection | undefined {
  return sections.find((section) => section.type === type);
}

export function homepageHeroSlides(
  section: StorefrontHomepageSection | undefined,
): StorefrontHomepageHeroSlide[] {
  const slides = asRecord(section?.content)?.slides;
  if (!Array.isArray(slides)) return [];
  return slides
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((slide) => ({
      heading:
        text(slide.heading) ||
        text(slide.heading_en) ||
        text(slide.heading_ar),
      heading_en: text(slide.heading_en) || text(slide.heading),
      heading_ar: text(slide.heading_ar) || null,
      subheading: text(slide.subheading) || text(slide.subheading_en) || null,
      subheading_en: text(slide.subheading_en) || text(slide.subheading) || null,
      subheading_ar: text(slide.subheading_ar) || null,
      button_text: text(slide.button_text) || text(slide.button_text_en) || null,
      button_text_en:
        text(slide.button_text_en) || text(slide.button_text) || null,
      button_text_ar: text(slide.button_text_ar) || null,
      button_url: text(slide.button_url) || null,
      background_image_url: mediaUrl(text(slide.background_image_url)) || null,
      sort_order: Number(slide.sort_order ?? 0),
    }))
    .filter((slide) => Boolean(slide.heading && slide.background_image_url))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

export function homepageRoutineCategories(
  section: StorefrontHomepageSection | undefined,
): StorefrontHomepageRoutineCategory[] {
  const categories = asRecord(section?.content)?.categories;
  if (!Array.isArray(categories)) return [];
  return categories
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((category) => ({
      id: Number(category.id),
      slug: text(category.slug),
      name: text(category.name) || text(category.name_en),
      name_en: text(category.name_en) || text(category.name),
      name_ar: text(category.name_ar) || null,
      image_url: mediaUrl(text(category.image_url)) || null,
      sort_order: Number(category.sort_order ?? 0),
    }))
    .filter((category) => Number.isFinite(category.id) && category.slug);
}

export function homepageParallaxBody(
  section: StorefrontHomepageSection | undefined,
  ar: boolean,
): string {
  const content = asRecord(section?.content);
  if (!content) return "";
  if (ar) return text(content.body_ar) || text(content.body) || text(content.body_en);
  return text(content.body_en) || text(content.body);
}

export function splitCmsParagraphs(value: string): string[] {
  return value
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function loadHomepage(locale: "en" | "ar") {
  const cached = homepageRequests.get(locale);
  if (cached) return cached;
  const request = storeApi
    .homepage(locale)
    .then((res) => (Array.isArray(res.data) ? res.data : []))
    .catch((error) => {
      homepageRequests.delete(locale);
      throw error;
    });
  homepageRequests.set(locale, request);
  return request;
}

export function useHomepageCms() {
  const locale = useShop((s) => s.locale);
  const apiLocale = locale === "ar" ? "ar" : "en";
  const [sections, setSections] = useState<StorefrontHomepageSection[]>([]);

  useEffect(() => {
    let cancelled = false;
    void loadHomepage(apiLocale)
      .then((data) => {
        if (!cancelled) setSections(data);
      })
      .catch(() => {
        if (!cancelled) setSections([]);
      });
    return () => {
      cancelled = true;
    };
  }, [apiLocale]);

  return { sections };
}
