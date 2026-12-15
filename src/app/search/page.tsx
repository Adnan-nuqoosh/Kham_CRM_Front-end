"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { findProductByCode, storeApi, mapProduct, type UiProduct } from "@/lib/api";
import { useCatalog } from "@/lib/catalog-data";
import { BarcodeScanButton } from "@/components/barcode-scan-button";
import { ProductCard } from "@/components/product-card";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const { products, searchProducts } = useCatalog();
  const [draft, setDraft] = useState(q);
  const [remote, setRemote] = useState<UiProduct[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDraft(q);
  }, [q]);

  useEffect(() => {
    if (!q.trim()) {
      setRemote([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void storeApi
      .products({ search: q, per_page: 48 })
      .then((res) => {
        if (!cancelled) setRemote(res.data.map(mapProduct));
      })
      .catch(() => {
        if (!cancelled) setRemote(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q]);

  const list = useMemo(() => {
    const local = searchProducts(q);
    if (remote && remote.length > 0) {
      const seen = new Set(remote.map((product) => product.slug));
      return [...remote, ...local.filter((product) => !seen.has(product.slug))];
    }
    if (local.length > 0) return local;
    return remote ?? [];
  }, [remote, q, searchProducts]);

  function submit(code: string) {
    const next = code.trim();
    const exact = findProductByCode(products, next);
    if (exact) {
      router.push(`/product/${exact.slug}`);
      return;
    }
    router.push(next ? `/search?q=${encodeURIComponent(next)}` : "/search");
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
          placeholder="Search or scan a barcode"
          className="h-11 min-w-0 flex-1 rounded-full border border-border bg-paper px-4 text-sm outline-none placeholder:text-muted focus:border-olive/40"
        />
        <BarcodeScanButton
          onScan={(code) => {
            setDraft(code);
            submit(code);
          }}
        />
      </form>
      <p className="mt-3 text-sm text-muted">
        {loading ? "Searching…" : `${list.length} products`}
      </p>
      <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={<div className="px-6 py-12 text-sm text-muted">Loading…</div>}
    >
      <SearchContent />
    </Suspense>
  );
}
