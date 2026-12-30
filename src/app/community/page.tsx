"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  friendlyApiError,
  mediaUrl,
  storeApi,
  type StorefrontCommunity,
} from "@/lib/api";
import { useShop } from "@/lib/store";
import { SectionLoader } from "@/components/section-loaders";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

const communityRequests = new Map<string, Promise<StorefrontCommunity>>();

function communityLinks(links: StorefrontCommunity["links"]) {
  if (!Array.isArray(links)) return [];
  return links
    .map((item) => {
      if (typeof item === "string") {
        const href = item.trim();
        return href ? { label: href, href } : null;
      }
      if (!item || typeof item !== "object") return null;
      const href = String(
        item.url || item.href || item.link_url || "",
      ).trim();
      if (!href) return null;
      const label = String(
        item.label || item.title || item.name || href,
      ).trim();
      return { label, href };
    })
    .filter((item): item is { label: string; href: string } => Boolean(item));
}

function loadCommunity(locale: "en" | "ar") {
  const cached = communityRequests.get(locale);
  if (cached) return cached;
  const request = storeApi
    .community(locale)
    .then((res) => res.data)
    .catch((err) => {
      communityRequests.delete(locale);
      throw err;
    });
  communityRequests.set(locale, request);
  return request;
}

export default function CommunityPage() {
  const locale = useShop((s) => s.locale);
  const copy = t(locale);
  const ar = locale === "ar";
  const [data, setData] = useState<StorefrontCommunity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void loadCommunity(locale === "ar" ? "ar" : "en")
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            friendlyApiError(err, "We couldn’t load the community page."),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const intro =
    data?.intro ||
    "Table nights, hammam mornings, a letter once a month. The community is the city, gathered.";
  const title = data?.title?.trim() || copy.community;
  const links = communityLinks(data?.links);

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={title}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: title },
        ]}
        description={intro}
        image="/images/cairo-edit.jpg"
      />
      <div className="mx-auto max-w-2xl px-2 py-16">
        {loading ? (
          <SectionLoader label={ar ? "جارٍ التحميل" : "Loading community"} />
        ) : error ? (
          <p className="text-sm text-muted">{error}</p>
        ) : (
          <>
            <p className="font-display text-3xl leading-snug">{intro}</p>
            <div className="mt-10 space-y-10">
              {(data?.sections ?? []).map((section, i) => (
                <article key={section.key || i}>
                  {section.image_url ? (
                    <img
                      src={mediaUrl(section.image_url)}
                      alt=""
                      className="mb-4 aspect-[16/9] w-full rounded-2xl object-cover"
                    />
                  ) : null}
                  <h2 className="font-display text-2xl">{section.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink/80">
                    {section.body}
                  </p>
                  {section.link_url ? (
                    <a
                      href={section.link_url}
                      className="mt-3 inline-block text-xs uppercase tracking-[0.16em] underline"
                    >
                      Learn more
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
            {links.length > 0 ? (
              <ul className="mt-10 space-y-3">
                {links.map((link) => (
                  <li key={`${link.href}-${link.label}`}>
                    <a
                      href={link.href}
                      className="text-xs uppercase tracking-[0.16em] underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
        <Link href="/edit" className="mt-8 inline-block">
          <Button>Read the edit</Button>
        </Link>
      </div>
    </div>
  );
}
