"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { ProductCard } from "@/components/product-card";
import { ProductSkeletonGrid } from "@/components/section-loaders";
import { accountHref } from "@/lib/account-href";
import { useCatalog } from "@/lib/catalog-data";
import { t } from "@/lib/i18n";
import { useHydrated, useShop } from "@/lib/store";

export default function WishlistPage() {
  const router = useRouter();
  const wishlist = useShop((s) => s.wishlist);
  const token = useShop((s) => s.token);
  const locale = useShop((s) => s.locale);
  const accountsEnabled = useShop((s) => s.customerAccountsEnabled);
  const wishlistEnabled = useShop((s) => s.wishlistEnabled);
  const hydrated = useHydrated();
  const { getProduct, loading } = useCatalog();
  const ar = hydrated && locale === "ar";
  const copy = t(hydrated ? locale : "en");
  const list = wishlist
    .map((slug) => getProduct(slug))
    .filter((product) => product != null);
  const title = copy.wishlist;
  const signedIn = Boolean(hydrated && token && accountsEnabled);
  const waiting =
    !hydrated ||
    !wishlistEnabled ||
    signedIn ||
    (wishlist.length > 0 && loading);

  useEffect(() => {
    if (!wishlistEnabled) {
      router.replace("/shop");
      return;
    }
    if (signedIn) router.replace(accountHref("wishlist"));
  }, [signedIn, router, wishlistEnabled]);

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={title}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: title },
        ]}
        description={
          ar
            ? "المنتجات التي حفظتها لتعود إليها لاحقاً."
            : "Pieces you saved to come back to later."
        }
      />

      {waiting ? (
        <ProductSkeletonGrid
          className="mt-8"
          count={Math.min(Math.max(wishlist.length, 4), 8)}
        />
      ) : list.length === 0 ? (
        <div className="cart-empty">
          <p>{ar ? "لا توجد منتجات محفوظة بعد." : "Nothing saved yet."}</p>
          <Link href="/shop" className="kham-cta cart-continue">
            {copy.continue}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
          {list.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
