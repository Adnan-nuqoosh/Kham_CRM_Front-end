"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { findProductByCode } from "@/lib/api";
import { useCatalog } from "@/lib/catalog-data";
import { useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

const ANIM_MS = 320;

export function SearchOverlay() {
  const [open, setOpen] = useState(false);
  const [present, setPresent] = useState(false);
  const [entered, setEntered] = useState(false);
  const [q, setQ] = useState("");
  const locale = useShop((s) => s.locale);
  const router = useRouter();
  const { brands, products, searchProducts } = useCatalog();
  const ar = locale === "ar";

  function close() {
    setOpen(false);
  }

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("kham:open-search", on);
    return () => window.removeEventListener("kham:open-search", on);
  }, []);

  useEffect(() => {
    if (open) {
      setPresent(true);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setEntered(true));
      });
      return () => cancelAnimationFrame(id);
    }
    setEntered(false);
    const timer = window.setTimeout(() => setPresent(false), ANIM_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!present) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [present]);

  const results = useMemo(() => searchProducts(q).slice(0, 8), [q, searchProducts]);
  const brandHits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return brands
      .filter(
        (b) =>
          b.name.toLowerCase().includes(s) || b.nameAr.toLowerCase().includes(s),
      )
      .slice(0, 4);
  }, [q, brands]);

  if (!present) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className={cn(
          "absolute inset-0 bg-ink/40 transition-opacity duration-300 ease-out",
          entered ? "opacity-100" : "opacity-0",
        )}
        aria-label={ar ? "إغلاق البحث" : "Close search"}
        onClick={close}
      />
      <div
        className={cn(
          "relative mx-auto mt-0 max-w-2xl bg-paper shadow-2xl transition-[transform,opacity] duration-300 ease-out sm:mt-16 sm:rounded-2xl",
          entered
            ? "translate-y-0 opacity-100"
            : "-translate-y-6 opacity-0 sm:-translate-y-8",
        )}
        role="dialog"
        aria-modal="true"
        aria-label={ar ? "بحث" : "Search"}
      >
        <form
          className="flex items-center gap-3 border-b border-border px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            const exact = findProductByCode(products, q);
            close();
            if (exact) {
              router.push(`/product/${exact.slug}`);
              return;
            }
            router.push(`/search?q=${encodeURIComponent(q)}`);
          }}
        >
          <Search className="size-5 text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={
              ar ? "ابحث عن منتجات وعلامات والمزيد" : "Search products, brands, and more"
            }
            className="h-11 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          />
          <button
            type="button"
            className="grid size-9 shrink-0 place-items-center rounded-full text-[#2a3128] transition-colors hover:bg-[#d7c1aa]/45"
            onClick={close}
            aria-label={ar ? "إغلاق البحث" : "Close search"}
          >
            <X className="size-5" strokeWidth={1.6} />
          </button>
        </form>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
          {q.trim() === "" ? (
            <p className="py-8 text-center text-sm text-muted">
              Try “argan”, “hammam”, or a brand name.
            </p>
          ) : (
            <>
              {brandHits.length > 0 && (
                <div className="mb-4">
                  <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-muted">
                    Brands
                  </p>
                  {brandHits.map((b) => (
                    <Link
                      key={b.slug}
                      href={`/brands/${b.slug}`}
                      onClick={close}
                      className="block py-2 hover:text-olive"
                    >
                      {ar ? b.nameAr : b.name}
                    </Link>
                  ))}
                </div>
              )}
              {results.length === 0 && brandHits.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">No matches.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {results.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={`/product/${p.slug}`}
                        onClick={close}
                        className="flex items-center gap-3 py-3 hover:bg-cream"
                      >
                        <img
                          src={p.image}
                          alt=""
                          className="size-14 rounded-md object-cover"
                        />
                        <div>
                          <p className="font-display text-lg">
                            {ar ? p.nameAr : p.name}
                          </p>
                          <p className="text-xs text-muted">{p.size}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
