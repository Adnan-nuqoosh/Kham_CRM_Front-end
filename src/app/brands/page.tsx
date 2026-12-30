"use client";

import Link from "next/link";
import { useCatalog } from "@/lib/catalog-data";
import { useShop } from "@/lib/store";
import { SectionLoader } from "@/components/section-loaders";
import { bannerImage, ShopHeroBanner } from "@/components/shop-hero-banner";

export default function BrandsPage() {
  const locale = useShop((s) => s.locale);
  const ar = locale === "ar";
  const { brands, productsByBrand, loading } = useCatalog();

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={ar ? "العلامات" : "Brands"}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: ar ? "العلامات" : "Brands" },
        ]}
        description={
          ar
            ? "بيوت مختارة من مصر والمغرب وما حولهما."
            : "Curated houses from Egypt, Morocco and beyond."
        }
        image={bannerImage()}
      />
      {loading ? (
        <SectionLoader label={ar ? "جارٍ تحميل العلامات" : "Loading brands"} />
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((b) => {
            const n = productsByBrand(b.slug).length;
            return (
              <Link
                key={b.slug}
                href={`/brands/${b.slug}`}
                className="rounded-2xl border border-border bg-paper p-6 transition-colors hover:bg-sand/40"
              >
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">
                  {ar ? b.originAr : b.origin}
                </p>
                <h2 className="mt-2 font-display text-3xl">
                  {ar ? b.nameAr : b.name}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {ar ? b.taglineAr : b.tagline}
                </p>
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-ink/75">
                  {b.story}
                </p>
                <p className="mt-6 text-xs uppercase tracking-[0.16em] text-olive">
                  {n} products →
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
