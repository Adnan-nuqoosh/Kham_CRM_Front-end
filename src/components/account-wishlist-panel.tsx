"use client";

import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { ProductSkeletonGrid } from "@/components/section-loaders";
import { useCatalog } from "@/lib/catalog-data";
import { t } from "@/lib/i18n";
import { useShop } from "@/lib/store";

export function AccountWishlistPanel({ ar }: { ar: boolean }) {
  const wishlist = useShop((s) => s.wishlist);
  const locale = useShop((s) => s.locale);
  const { getProduct, loading } = useCatalog();
  const copy = t(locale);
  const list = wishlist
    .map((slug) => getProduct(slug))
    .filter((product) => product != null);
  const waiting = wishlist.length > 0 && loading;

  if (waiting) {
    return (
      <section className="account-panel">
        <h2>{ar ? "المفضلة" : "Wishlist"}</h2>
        <ProductSkeletonGrid
          className="account-wishlist-grid"
          count={Math.min(Math.max(wishlist.length, 3), 6)}
        />
      </section>
    );
  }

  if (list.length === 0) {
    return (
      <section className="account-panel">
        <h2>{ar ? "المفضلة" : "Wishlist"}</h2>
        <p className="account-muted">
          {ar ? "لا توجد منتجات محفوظة بعد." : "Nothing saved yet."}
        </p>
        <div className="account-form-actions">
          <Link href="/shop" className="kham-cta account-save">
            {copy.continue}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="account-panel">
      <h2>{ar ? "المفضلة" : "Wishlist"}</h2>
      <div className="account-wishlist-grid">
        {list.map((product) => (
          <ProductCard key={product.slug} product={product} />
        ))}
      </div>
    </section>
  );
}
