"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCatalog } from "@/lib/catalog-data";
import { useShop } from "@/lib/store";
import { ProductCard } from "@/components/product-card";
import { ProductSkeletonGrid, SectionLoader } from "@/components/section-loaders";
import { bannerImage, ShopHeroBanner } from "@/components/shop-hero-banner";

export default function BrandPage() {
  const params = useParams();
  const slug = String(params.slug ?? "");
  const { getBrand, productsByBrand, loading } = useCatalog();
  const brand = getBrand(slug);
  const locale = useShop((s) => s.locale);
  const ar = locale === "ar";
  const list = productsByBrand(slug);

  if (loading && !brand) {
    return <SectionLoader label={ar ? "جارٍ تحميل العلامة" : "Loading brand"} />;
  }

  if (!brand) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <h1 className="font-display text-4xl">Brand not found</h1>
        <Link href="/brands" className="mt-6 inline-block text-sm underline">
          All brands
        </Link>
      </div>
    );
  }

  const title = ar ? brand.nameAr : brand.name;
  const productImage = list.find(
    (p) => p.image && !p.image.includes("placeholder"),
  )?.image;
  const description =
    brand.story ||
    (ar
      ? `منتجات ${brand.nameAr} المختارة في خام القاهرة.`
      : `A curated edit of ${brand.name} at KHAM Cairo.`);

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={title}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { href: "/brands", label: ar ? "العلامات" : "Brands" },
          { label: title },
        ]}
        description={description}
        image={bannerImage(brand.logo, productImage)}
        fallbacks={[productImage]}
      />
      {loading && list.length === 0 ? (
        <ProductSkeletonGrid className="mt-10" />
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
