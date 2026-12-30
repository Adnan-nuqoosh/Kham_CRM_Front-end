"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { findProductByCode, type UiProduct } from "@/lib/api";
import { useCatalog } from "@/lib/catalog-data";
import { resolveMarketId } from "@/lib/markets";
import { fetchStorefrontProducts } from "@/lib/storefront-product-query";
import { useShop } from "@/lib/store";
import { ProductCard } from "@/components/product-card";
import {
  InlineMicroSpinner,
  ProductSkeletonGrid,
  SectionLoader,
} from "@/components/section-loaders";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const brand = searchParams.get("brand") ?? undefined;
  const category = searchParams.get("category") ?? undefined;
  const sort = searchParams.get("sort") ?? undefined;
  const locale = useShop((s) => s.locale);
  const marketCode = useShop((s) => s.marketCode);
  const ar = locale === "ar";
  const bootstrapMarkets = useShop((s) => s.bootstrapMarkets);
  const {
    products,
    categories,
    searchProducts,
    loading: catalogLoading,
    marketId,
  } = useCatalog();
  const [draft, setDraft] = useState(q);
  const [remote, setRemote] = useState<UiProduct[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDraft(q);
  }, [q]);

  useEffect(() => {
    if (!q.trim() && !brand && !category) {
      setRemote([]);
      setLoading(false);
      return;
    }
    if (category && categories.length === 0 && catalogLoading) {
      setLoading(true);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        await bootstrapMarkets();
        const liveMarketId = resolveMarketId(marketCode) || marketId;
        const rows = await fetchStorefrontProducts({
          marketId: liveMarketId,
          search: q,
          brand,
          category,
          sort,
          categories,
        });
        if (!cancelled) setRemote(rows);
      } catch {
        if (!cancelled) setRemote(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    q,
    brand,
    category,
    sort,
    catalogLoading,
    categories,
    marketCode,
    marketId,
    bootstrapMarkets,
  ]);

  const list = useMemo(() => {
    if (remote) return remote;
    return searchProducts(q);
  }, [remote, q, searchProducts]);

  function submit(code: string) {
    const next = code.trim();
    const exact = findProductByCode(products, next);
    if (exact) {
      router.push(`/product/${exact.slug}`);
      return;
    }
    const params = new URLSearchParams();
    if (next) params.set("q", next);
    if (brand) params.set("brand", brand);
    if (category) params.set("category", category);
    if (sort) params.set("sort", sort);
    const query = params.toString();
    router.push(query ? `/search?${query}` : "/search");
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted">Search</p>
      <h1 className="mt-2 font-display text-5xl">
        {q ? `Results for “${q}”` : "Search"}
      </h1>
      <form
        className="mt-6 flex max-w-xl items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            ar ? "ابحث عن منتجات وعلامات والمزيد" : "Search products, brands, and more"
          }
          className="h-11 min-w-0 flex-1 rounded-full border border-border bg-paper px-4 text-sm outline-none placeholder:text-muted focus:border-olive/40"
        />
      </form>
      <div className="mt-3">
        {loading ? (
          <InlineMicroSpinner label="Searching products" />
        ) : (
          <p className="text-sm text-muted">{list.length} products</p>
        )}
      </div>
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

export default function SearchPage() {
  return (
    <Suspense
      fallback={<SectionLoader label="Loading search" />}
    >
      <SearchContent />
    </Suspense>
  );
}
