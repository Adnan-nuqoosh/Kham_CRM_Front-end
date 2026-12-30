"use client";

import Link from "next/link";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { useShop } from "@/lib/store";

export default function AboutPage() {
  const locale = useShop((s) => s.locale);
  const copy = t(locale);
  const ar = locale === "ar";
  const title = copy.about;

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={title}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: title },
        ]}
        description={
          ar ? "أصيلة دائماً. منتقاة دائماً." : "Always authentic. Always curated."
        }
        image="/images/hero.jpg"
      />
      <article className="mx-auto max-w-2xl px-2 py-16 text-center text-sm leading-relaxed text-ink/80">
        <p className="font-display text-3xl leading-snug text-ink">
          KHAM Cairo is a marketplace, not a factory. We exist so that a bottle pressed in the
          Souss, a hydrosol distilled in Fayoum, an attar composed in Dubai can share a single
          shelf — and a single standard.
        </p>
        <p className="mt-6">
          The name is from the Arabic for “raw”: kham. We look for formulas that have not been
          talked into something they are not. Clean does not mean scentless. Natural does not
          mean naïve. Regional does not mean folkloric. We buy from ateliers we have visited, or
          from people who have.
        </p>
        <p className="mt-6">
          The house line carries our name. Everything else is someone else's life's work, placed
          with care. Free delivery in Egypt over EGP 1,000. We ship to the Gulf. The ritual is
          older than any of us.
        </p>
        <p className="mt-6">Garden City, Cairo.</p>
        <Link href="/shop" className="mt-10 inline-block">
          <Button>Shop the collection</Button>
        </Link>
      </article>
    </div>
  );
}
