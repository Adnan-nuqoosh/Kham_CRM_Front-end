"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export const DEFAULT_BANNER_IMAGE = "/images/hero.jpg";

function usableImage(src?: string | null) {
  const value = src?.trim();
  if (!value || value.includes("placeholder")) return "";
  return value;
}

export function bannerImage(
  ...candidates: Array<string | null | undefined>
) {
  return candidates.map(usableImage).find(Boolean) || DEFAULT_BANNER_IMAGE;
}

function uniqueSources(candidates: Array<string | null | undefined>) {
  const seen = new Set<string>();
  const sources: string[] = [];
  for (const src of [...candidates, DEFAULT_BANNER_IMAGE]) {
    const value = usableImage(src);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    sources.push(value);
  }
  return sources;
}

export function ShopHeroBanner({
  title,
  crumbs,
  description,
  image,
  fallbacks = [],
}: {
  title: string;
  crumbs: Array<{ href?: string; label: string }>;
  description?: string;
  image?: string | null;
  fallbacks?: Array<string | null | undefined>;
}) {
  const fallbackKey = fallbacks.filter(Boolean).join("|");
  const sources = useMemo(
    () => uniqueSources([image, ...fallbackKey.split("|")]),
    [image, fallbackKey],
  );
  const [index, setIndex] = useState(0);
  const src = sources[Math.min(index, sources.length - 1)] || DEFAULT_BANNER_IMAGE;

  useEffect(() => {
    setIndex(0);
  }, [sources]);

  return (
    <section className="shop-category-hero">
      <img
        src={src}
        alt=""
        className="shop-category-hero-media"
        onError={() => {
          setIndex((current) =>
            current < sources.length - 1 ? current + 1 : current,
          );
        }}
      />
      <div className="shop-category-hero-copy">
        <h1>{title}</h1>
        <p className="shop-category-hero-crumb">
          {crumbs.map((crumb, crumbIndex) => (
            <span key={`${crumb.label}-${crumbIndex}`}>
              {crumbIndex > 0 ? <span aria-hidden> » </span> : null}
              {crumb.href ? (
                <Link href={crumb.href}>{crumb.label}</Link>
              ) : (
                <span>{crumb.label}</span>
              )}
            </span>
          ))}
        </p>
        {description ? <p>{description}</p> : null}
      </div>
    </section>
  );
}
