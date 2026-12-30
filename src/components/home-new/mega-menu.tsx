"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useCatalog } from "@/lib/catalog-data";
import { cn } from "@/lib/utils";

type MegaLink = {
  href: string;
  label: string;
  labelAr: string;
};

const FALLBACK_CATEGORIES: MegaLink[] = [
  { href: "/shop", label: "Body", labelAr: "الجسم" },
  { href: "/shop", label: "Hair", labelAr: "الشعر" },
  { href: "/shop", label: "Face", labelAr: "الوجه" },
  { href: "/rituals", label: "Rituals", labelAr: "الطقوس" },
  { href: "/shop", label: "Oils", labelAr: "الزيوت" },
  { href: "/shop", label: "Soaps", labelAr: "الصابون" },
  { href: "/ingredients", label: "Ingredients", labelAr: "المكوّنات" },
  { href: "/brands", label: "Brands", labelAr: "العلامات" },
];

const FALLBACK_TYPES: MegaLink[] = [
  { href: "/shop", label: "Body care", labelAr: "عناية الجسم" },
  { href: "/shop", label: "Hair care", labelAr: "عناية الشعر" },
  { href: "/shop", label: "Face care", labelAr: "عناية الوجه" },
  { href: "/rituals", label: "Hammam", labelAr: "الحمّام" },
  { href: "/edit", label: "The Edit", labelAr: "التحرير" },
];

const FALLBACK_BRANDS: MegaLink[] = [
  { href: "/brands", label: "KHAM Cairo", labelAr: "خام القاهرة" },
  { href: "/brands", label: "House oils", labelAr: "زيوت الدار" },
  { href: "/brands", label: "Atlas soaps", labelAr: "صابون الأطلس" },
  { href: "/brands", label: "Nile botanicals", labelAr: "نباتات النيل" },
];

export function HomeNewMegaMenu({
  ar,
  onNavigate,
}: {
  ar: boolean;
  onNavigate: () => void;
}) {
  const { categories, brands, ingredients } = useCatalog();
  const parents = categories.filter((c) => c.parentId == null);
  const children = categories.filter((c) => c.parentId != null);

  const categoryLinks: MegaLink[] =
    parents.length > 0
      ? parents.slice(0, 8).map((c) => ({
          href: `/shop?category=${c.id}`,
          label: c.label,
          labelAr: c.labelAr,
        }))
      : FALLBACK_CATEGORIES;

  const typeLinks: MegaLink[] =
    children.length >= 3
      ? children.slice(0, 6).map((c) => ({
          href: `/shop?category=${c.id}`,
          label: c.label,
          labelAr: c.labelAr,
        }))
      : ingredients.length > 0
        ? ingredients.slice(0, 6).map((item) => ({
            href: `/ingredients/${item.slug}`,
            label: item.name,
            labelAr: item.nameAr,
          }))
        : children.length > 0
          ? children.slice(0, 6).map((c) => ({
              href: `/shop?category=${c.id}`,
              label: c.label,
              labelAr: c.labelAr,
            }))
          : FALLBACK_TYPES;

  const brandLinks: MegaLink[] =
    brands.length > 0
      ? brands.slice(0, 6).map((b) => ({
          href: `/brands/${b.slug}`,
          label: b.name,
          labelAr: b.nameAr,
        }))
      : FALLBACK_BRANDS;

  const leftCategories = categoryLinks.filter((_, i) => i % 2 === 0);
  const rightCategories = categoryLinks.filter((_, i) => i % 2 === 1);

  return (
    <div className="overflow-hidden rounded-[28px] bg-[#44583D] text-white shadow-[0_24px_60px_-28px_rgb(68_88_61_/_0.7)]">
      <div className="grid gap-8 px-8 py-8 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr] lg:gap-10 lg:px-10 lg:py-9">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D7C1AA]">
            {ar ? "تسوق حسب الفئة" : "Shop by category"}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3">
            <div className="flex flex-col gap-3">
              {leftCategories.map((item) => (
                <Link
                  key={item.href + item.label}
                  href={item.href}
                  onClick={onNavigate}
                  className="text-[15px] text-white hover:text-[#D7C1AA]"
                >
                  {ar ? item.labelAr : item.label}
                </Link>
              ))}
            </div>
            <div className="flex flex-col gap-3">
              {rightCategories.map((item) => (
                <Link
                  key={item.href + item.label}
                  href={item.href}
                  onClick={onNavigate}
                  className="text-[15px] text-white hover:text-[#D7C1AA]"
                >
                  {ar ? item.labelAr : item.label}
                </Link>
              ))}
            </div>
          </div>
          <Link
            href="/shop"
            onClick={onNavigate}
            className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#D7C1AA] hover:text-white"
          >
            {ar ? "كل المنتجات" : "Shop all products"}
            <ArrowRight className="size-3.5" strokeWidth={1.8} />
          </Link>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D7C1AA]">
            {ar ? "تسوق حسب النوع" : "Shop by type"}
          </p>
          <div className="mt-5 flex flex-col gap-3">
            {typeLinks.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={onNavigate}
                className="text-[15px] text-white hover:text-[#D7C1AA]"
              >
                {ar ? item.labelAr : item.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D7C1AA]">
            {ar ? "أبرز العلامات" : "Top brands"}
          </p>
          <div className="mt-5 flex flex-col gap-3">
            {brandLinks.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={onNavigate}
                className="text-[15px] text-white hover:text-[#D7C1AA]"
              >
                {ar ? item.labelAr : item.label}
              </Link>
            ))}
          </div>
          <Link
            href="/brands"
            onClick={onNavigate}
            className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#D7C1AA] hover:text-white"
          >
            {ar ? "كل العلامات" : "All brands"}
            <ArrowRight className="size-3.5" strokeWidth={1.8} />
          </Link>
        </div>

        <div className="relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-[22px] bg-[#D7C1AA] p-6 text-[#44583D]">
          <img
            src="/images/ritual-woman.jpg"
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#F6F3EE]/90 via-[#F6F3EE]/72 to-[#F6F3EE]/84" />
          <div className="relative">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em]">
              {ar ? "الدار" : "The house"}
            </p>
            <p
              className="mt-3 text-[28px] leading-[1.05]"
              style={{ fontFamily: '"Liberation Serif", serif' }}
            >
              {ar ? "تسوق المجموعة" : "Shop the collection"}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-[#44583D]">
              {ar
                ? "توصيل مجاني في مصر فوق ١٠٠٠ جنيه."
                : "Free delivery in Egypt over EGP 1,000."}
            </p>
          </div>
          <Link
            href="/shop"
            onClick={onNavigate}
            className="kham-cta relative mt-6 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em]"
          >
            {ar ? "تسوق الآن" : "Shop now"}
            <ArrowRight className="size-3.5" strokeWidth={1.8} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function HomeNewSimpleMenu({
  ar,
  items,
  onNavigate,
}: {
  ar: boolean;
  items: MegaLink[];
  onNavigate: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="kham-menu min-w-[196px]">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href + item.label}
            href={item.href}
            onClick={onNavigate}
            className={cn("kham-menu-item", active && "is-active")}
          >
            {ar ? item.labelAr : item.label}
          </Link>
        );
      })}
    </div>
  );
}
