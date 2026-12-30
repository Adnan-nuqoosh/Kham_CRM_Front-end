"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { findProductByCode, productMatchesQuery, type UiProduct } from "@/lib/api";
import { useCatalog } from "@/lib/catalog-data";
import { productMatchesCategoryFilter } from "@/lib/category-filter";
import { resolveMarketId } from "@/lib/markets";
import { fetchStorefrontProducts } from "@/lib/storefront-product-query";
import { useShop } from "@/lib/store";
import { ProductCard } from "@/components/product-card";
import {
  InlineMicroSpinner,
  ProductSkeletonGrid,
  SectionLoader,
} from "@/components/section-loaders";
import { bannerImage, ShopHeroBanner } from "@/components/shop-hero-banner";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const PAGE_SIZE_OPTIONS = [12, 24, 48] as const;
const DEFAULT_PAGE_SIZE = 12;

type ShopQuery = {
  category?: string;
  brand?: string;
  q?: string;
  page?: number;
  perPage?: number;
  stock?: string;
  min?: string;
  max?: string;
};

function shopHref(opts: ShopQuery) {
  const params = new URLSearchParams();
  if (opts.category) params.set("category", opts.category);
  if (opts.brand) params.set("brand", opts.brand);
  if (opts.q?.trim()) params.set("q", opts.q.trim());
  if (opts.stock) params.set("stock", opts.stock);
  if (opts.min) params.set("min", opts.min);
  if (opts.max) params.set("max", opts.max);
  if (opts.perPage && opts.perPage !== DEFAULT_PAGE_SIZE) {
    params.set("per_page", String(opts.perPage));
  }
  if (opts.page && opts.page > 1) params.set("page", String(opts.page));
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}

function pageWindow(current: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, total, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((n) => pages.add(n));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((n) => pages.add(n));
  return [...pages].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
}

function parseStock(value: string | null) {
  if (!value) return { inStock: false, outOfStock: false };
  const parts = new Set(value.split(",").map((part) => part.trim()));
  return {
    inStock: parts.has("in"),
    outOfStock: parts.has("out"),
  };
}

function stockParam(inStock: boolean, outOfStock: boolean) {
  if (inStock && outOfStock) return undefined;
  if (inStock) return "in";
  if (outOfStock) return "out";
  return undefined;
}

function FilterCard({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="shop-filter-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="shop-filter-toggle"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform duration-300 ease-out",
            open && "rotate-180",
          )}
          strokeWidth={1.8}
        />
      </button>
      <div
        className={cn(
          "grid min-w-0 transition-[grid-template-rows] duration-300 ease-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-w-0 overflow-hidden">
          <div className="shop-filter-body">{children}</div>
        </div>
      </div>
    </div>
  );
}

function FilterCheck({
  checked,
  disabled,
  label,
  count,
  nested,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  count?: number;
  nested?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "shop-filter-option",
        nested && "is-nested",
        disabled && "is-disabled",
      )}
    >
      <span className={cn("shop-filter-box", checked && "is-checked")} />
      <span className="min-w-0 truncate">{label}</span>
      {count != null ? <span className="shop-filter-count">({count})</span> : null}
    </button>
  );
}

function ShopContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const category = searchParams.get("category") ?? undefined;
  const brand = searchParams.get("brand") ?? undefined;
  const qParam = searchParams.get("q") ?? "";
  const stockQ = searchParams.get("stock");
  const minQ = searchParams.get("min") ?? "";
  const maxQ = searchParams.get("max") ?? "";
  const sortQ = searchParams.get("sort") ?? undefined;
  const pageQ = Number(searchParams.get("page") ?? "1");
  const page = Number.isFinite(pageQ) && pageQ > 0 ? Math.floor(pageQ) : 1;
  const perPageQ = Number(searchParams.get("per_page") ?? DEFAULT_PAGE_SIZE);
  const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(perPageQ)
    ? perPageQ
    : DEFAULT_PAGE_SIZE;
  const locale = useShop((s) => s.locale);
  const marketCode = useShop((s) => s.marketCode);
  const bootstrapMarkets = useShop((s) => s.bootstrapMarkets);
  const ar = locale === "ar";
  const { categories, brands, products, loading, error, marketId } = useCatalog();
  const [listed, setListed] = useState<UiProduct[] | null>(null);
  const [queryLoading, setQueryLoading] = useState(true);
  const stock = parseStock(stockQ);
  const [sort, setSort] = useState(sortQ ?? "featured");
  const [query, setQuery] = useState(qParam);
  const [minPrice, setMinPrice] = useState(minQ);
  const [maxPrice, setMaxPrice] = useState(maxQ);
  const [categoryOpen, setCategoryOpen] = useState(Boolean(category));
  const [brandOpen, setBrandOpen] = useState(Boolean(brand));
  const [availabilityOpen, setAvailabilityOpen] = useState(Boolean(stockQ));
  const [priceOpen, setPriceOpen] = useState(Boolean(minQ || maxQ));
  const [showOpen, setShowOpen] = useState(pageSize !== DEFAULT_PAGE_SIZE);
  const [openParents, setOpenParents] = useState<number[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersDrawer, setFiltersDrawer] = useState(false);

  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  useEffect(() => {
    setMinPrice(minQ);
    setMaxPrice(maxQ);
  }, [minQ, maxQ]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setFiltersDrawer(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!filtersOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFiltersOpen(false);
    }
    function onResize() {
      if (window.innerWidth >= 1024) setFiltersOpen(false);
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [filtersOpen]);

  const hrefBase: ShopQuery = {
    category,
    brand,
    q: qParam || undefined,
    perPage: pageSize,
    stock: stockQ || undefined,
    min: minQ || undefined,
    max: maxQ || undefined,
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === qParam.trim()) return;
    const t = window.setTimeout(() => {
      router.replace(
        shopHref({
          category,
          brand,
          q: trimmed || undefined,
          perPage: pageSize,
          stock: stockQ || undefined,
          min: minQ || undefined,
          max: maxQ || undefined,
          page: 1,
        }),
      );
    }, 250);
    return () => window.clearTimeout(t);
  }, [query, qParam, category, brand, pageSize, stockQ, minQ, maxQ, router]);

  useEffect(() => {
    const nextMin = minPrice.trim();
    const nextMax = maxPrice.trim();
    if (nextMin === minQ && nextMax === maxQ) return;
    const t = window.setTimeout(() => {
      router.replace(
        shopHref({
          category,
          brand,
          q: qParam || undefined,
          perPage: pageSize,
          stock: stockQ || undefined,
          min: nextMin || undefined,
          max: nextMax || undefined,
          page: 1,
        }),
      );
    }, 300);
    return () => window.clearTimeout(t);
  }, [minPrice, maxPrice, minQ, maxQ, category, brand, qParam, pageSize, stockQ, router]);

  useEffect(() => {
    let cancelled = false;
    setQueryLoading(true);
    void (async () => {
      try {
        await bootstrapMarkets();
        if (category && categories.length === 0 && loading) {
          setQueryLoading(true);
          return;
        }
        const liveMarketId = resolveMarketId(marketCode) || marketId;
        const rows = await fetchStorefrontProducts({
          marketId: liveMarketId,
          search: qParam,
          brand,
          category,
          sort,
          categories,
        });
        if (!cancelled) setListed(rows);
      } catch {
        if (!cancelled) setListed(null);
      } finally {
        if (!cancelled && !(category && categories.length === 0 && loading)) {
          setQueryLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    bootstrapMarkets,
    brand,
    categories,
    category,
    loading,
    marketCode,
    marketId,
    qParam,
    sort,
  ]);

  const searchedCatalog = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return products;
    return products.filter((p) => productMatchesQuery(p, term));
  }, [products, query]);

  const catalogListed = useMemo(() => {
    const term = query.trim().toLowerCase();
    const source = listed ?? products;
    const searchedSource = listed
      ? source
      : !term
        ? source
        : source.filter((p) => productMatchesQuery(p, term));
    return searchedSource.filter((p) =>
      productMatchesCategoryFilter(p.category, category, categories),
    );
  }, [listed, products, query, category, categories]);

  const searched = catalogListed;

  const minValue = minQ.trim() === "" ? null : Number(minQ);
  const maxValue = maxQ.trim() === "" ? null : Number(maxQ);

  function matchesPrice(product: UiProduct) {
    if (minValue != null && Number.isFinite(minValue) && product.priceEgp < minValue) {
      return false;
    }
    if (maxValue != null && Number.isFinite(maxValue) && product.priceEgp > maxValue) {
      return false;
    }
    return true;
  }

  function matchesStock(product: UiProduct) {
    if (stock.inStock && !stock.outOfStock) return product.inStock;
    if (stock.outOfStock && !stock.inStock) return !product.inStock;
    return true;
  }

  const list = useMemo(() => {
    let next = searched
      .filter((p) => matchesPrice(p) && matchesStock(p))
      .slice();
    if (category) {
      next = next.filter((p) =>
        productMatchesCategoryFilter(p.category, category, categories),
      );
    }
    if (brand) next = next.filter((p) => p.brand === brand);
    if (sort === "price-asc") next.sort((a, b) => a.priceEgp - b.priceEgp);
    else if (sort === "price-desc") next.sort((a, b) => b.priceEgp - a.priceEgp);
    else if (sort === "name") next.sort((a, b) => a.name.localeCompare(b.name));
    return next;
  }, [searched, category, brand, sort, minValue, maxValue, stock.inStock, stock.outOfStock, categories]);

  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return list.slice(start, start + pageSize);
  }, [list, currentPage, pageSize]);

  const filterKey = `${category ?? ""}|${brand ?? ""}|${sort}|${pageSize}|${query.trim()}|${stockQ ?? ""}|${minQ}|${maxQ}`;
  const prevFilterKey = useRef(filterKey);

  useEffect(() => {
    if (prevFilterKey.current === filterKey) return;
    prevFilterKey.current = filterKey;
    if (page !== 1) {
      router.replace(
        shopHref({
          ...hrefBase,
          q: query.trim() || undefined,
          page: 1,
        }),
      );
    }
  }, [filterKey, page, hrefBase, query, router]);

  useEffect(() => {
    if (page !== currentPage) {
      router.replace(
        shopHref({
          ...hrefBase,
          page: currentPage,
        }),
      );
    }
  }, [page, currentPage, hrefBase, router]);

  const cat = categories.find((c) => c.id === category);
  const parentCat =
    cat?.parentId != null
      ? categories.find((c) => c.categoryId === cat.parentId)
      : undefined;
  const br = brands.find((b) => b.slug === brand);
  const title = cat
    ? ar
      ? cat.labelAr
      : cat.label
    : br
      ? ar
        ? br.nameAr
        : br.name
      : ar
        ? "تسوق"
      : "Shop";
  const categoryDescription = cat
    ? (ar ? cat.descriptionAr : cat.description) ||
      (ar
        ? `مجموعة مختارة من ${cat.labelAr} من مصر والمغرب وما حولهما.`
        : `A curated edit of ${cat.label.toLowerCase()} from Egypt, Morocco and beyond.`)
    : "";
  const brandProductImage = br
    ? products.find(
        (p) => p.brand === br.slug && p.image && !p.image.includes("placeholder"),
      )?.image
    : undefined;
  const heroImage = cat
    ? bannerImage(cat.image, parentCat?.image)
    : br
      ? bannerImage(br.logo, brandProductImage)
      : bannerImage();
  const heroFallbacks = cat
    ? [parentCat?.image]
    : br
      ? [brandProductImage]
      : [];
  const heroDescription = cat
    ? categoryDescription
    : br
      ? br.story ||
        (ar
          ? `منتجات ${br.nameAr} المختارة في خام القاهرة.`
          : `A curated edit of ${br.name} at KHAM Cairo.`)
      : ar
        ? "سوق مختارة للجمال والعافية من مصر والمغرب والعالم."
        : "A curated marketplace of authentic beauty, wellness and lifestyle from Egypt, Morocco and around the world.";
  const heroCrumbs = cat
    ? [
        { href: "/", label: ar ? "الرئيسية" : "Home" },
        ...(parentCat
          ? [
              {
                href: `/shop?category=${parentCat.id}`,
                label: ar ? parentCat.labelAr : parentCat.label,
              },
            ]
          : []),
        { label: title },
      ]
    : br
      ? [
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { href: "/shop", label: ar ? "تسوق" : "Shop" },
          { label: title },
        ]
      : [
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: title },
        ];

  const parentCategories = useMemo(
    () => categories.filter((c) => c.parentId == null),
    [categories],
  );
  const childrenByParent = useMemo(() => {
    const grouped = new Map<number, typeof categories>();
    for (const item of categories) {
      if (item.parentId == null) continue;
      const list = grouped.get(item.parentId) ?? [];
      list.push(item);
      grouped.set(item.parentId, list);
    }
    return grouped;
  }, [categories]);

  useEffect(() => {
    if (!category) return;
    setCategoryOpen(true);
    const current = categories.find((c) => c.id === category);
    if (current?.parentId == null) return;
    setOpenParents((open) =>
      open.includes(current.parentId!) ? open : [...open, current.parentId!],
    );
  }, [category, categories]);

  const facetBase = useMemo(
    () => searchedCatalog.filter((p) => matchesPrice(p) && matchesStock(p)),
    [searchedCatalog, minValue, maxValue, stock.inStock, stock.outOfStock],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    const pool = facetBase.filter((p) => !brand || p.brand === brand);
    for (const product of pool) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return counts;
  }, [facetBase, brand]);

  const brandCounts = useMemo(() => {
    const counts = new Map<string, number>();
    const pool = facetBase.filter((p) =>
      productMatchesCategoryFilter(p.category, category, categories),
    );
    for (const product of pool) {
      counts.set(product.brand, (counts.get(product.brand) ?? 0) + 1);
    }
    return counts;
  }, [facetBase, category, categories]);

  const availabilityCounts = useMemo(() => {
    const pool = searched.filter(
      (p) =>
        matchesPrice(p) &&
        productMatchesCategoryFilter(p.category, category, categories) &&
        (!brand || p.brand === brand),
    );
    return {
      inStock: pool.filter((p) => p.inStock).length,
      outOfStock: pool.filter((p) => !p.inStock).length,
    };
  }, [searched, category, brand, minValue, maxValue, categories]);

  const from = list.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, list.length);
  const hasActiveFilters = Boolean(
    category || brand || stockQ || minQ || maxQ || qParam,
  );

  function replaceFilters(next: Partial<ShopQuery>) {
    router.replace(
      shopHref({
        ...hrefBase,
        ...next,
        page: 1,
      }),
    );
  }

  function setPageSize(next: string) {
    const sizeValue = Number(next);
    router.replace(
      shopHref({
        ...hrefBase,
        perPage: sizeValue,
        page: 1,
      }),
    );
  }

  const pages = pageWindow(currentPage, totalPages);

  function categoryCount(id: string, categoryId: number) {
    const children = childrenByParent.get(categoryId) ?? [];
    return (
      (categoryCounts.get(id) ?? 0) +
      children.reduce((sum, child) => sum + (categoryCounts.get(child.id) ?? 0), 0)
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      {error ? (
        <p className="mb-4 rounded-xl bg-[#F6F3EE] px-4 py-3 text-sm text-[#44583D]">
          {error}
        </p>
      ) : null}
      <ShopHeroBanner
        title={title}
        crumbs={heroCrumbs}
        description={heroDescription}
        image={heroImage}
        fallbacks={heroFallbacks}
      />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[300px_1fr] lg:gap-8">
        <button
          type="button"
          className={cn("shop-filter-backdrop lg:hidden", filtersOpen && "is-open")}
          aria-label={ar ? "إغلاق عوامل التصفية" : "Close filters"}
          tabIndex={filtersOpen ? 0 : -1}
          onClick={() => setFiltersOpen(false)}
        />
        <aside
          id="shop-filters"
          className={cn(
            "shop-filters overflow-x-hidden lg:sticky lg:top-28 lg:self-start",
            filtersOpen && "is-open",
          )}
          inert={filtersDrawer && !filtersOpen ? true : undefined}
        >
          <div className="shop-filters-head lg:hidden">
            <p>{ar ? "عوامل التصفية" : "Filters"}</p>
            <button
              type="button"
              className="shop-filters-close"
              aria-label={ar ? "إغلاق عوامل التصفية" : "Close filters"}
              onClick={() => setFiltersOpen(false)}
            >
              <X className="size-4" strokeWidth={1.6} />
            </button>
          </div>
          <div className="shop-filters-body flex min-w-0 flex-col gap-3 overflow-x-hidden">
            <label className="shop-filter-card relative block px-3 py-2">
              <span className="sr-only">{ar ? "ابحث عن منتجات وعلامات والمزيد" : "Search products, brands, and more"}</span>
              <Search
                className="pointer-events-none absolute start-6 top-1/2 size-4 -translate-y-1/2 text-[#44583D]/55"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  const code = e.currentTarget.value.trim();
                  const exact = findProductByCode(products, code);
                  if (exact) {
                    router.push(`/product/${exact.slug}`);
                    return;
                  }
                  router.replace(
                    shopHref({
                      ...hrefBase,
                      q: code || undefined,
                      page: 1,
                    }),
                  );
                }}
                placeholder={
                  ar ? "ابحث عن منتجات وعلامات والمزيد" : "Search products, brands, and more"
                }
                className="h-11 w-full rounded-[14px] bg-transparent pe-9 ps-9 text-sm text-[#44583D] outline-none placeholder:text-[#44583D]/45"
              />
              {query ? (
                <button
                  type="button"
                  aria-label={ar ? "مسح البحث" : "Clear search"}
                  onClick={() => setQuery("")}
                  className="absolute end-4 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-[#44583D]/60 hover:bg-white hover:text-[#44583D]"
                >
                  <X className="size-3.5" strokeWidth={1.6} />
                </button>
              ) : null}
            </label>

            <FilterCard
              title={ar ? "الفئة" : "Category"}
              open={categoryOpen}
              onToggle={() => setCategoryOpen((v) => !v)}
            >
              <div className="shop-filter-row">
                <FilterCheck
                  checked={!category}
                  label={ar ? "الكل" : "All"}
                  count={facetBase.filter((p) => !brand || p.brand === brand).length}
                  onToggle={() => replaceFilters({ category: undefined })}
                />
                <span className="shop-filter-expand-spacer" aria-hidden />
              </div>
              {parentCategories.map((c) => {
                const children = childrenByParent.get(c.categoryId) ?? [];
                const expanded = openParents.includes(c.categoryId);
                const label = ar ? c.labelAr : c.label;
                const count = categoryCount(c.id, c.categoryId);
                return (
                  <div key={c.id} className="shop-filter-group">
                    <div className="shop-filter-row">
                      <FilterCheck
                        checked={category === c.id}
                        label={label}
                        count={count}
                        onToggle={() => {
                          replaceFilters({
                            category: category === c.id ? undefined : c.id,
                          });
                          if (children.length === 0) return;
                          setOpenParents((open) =>
                            open.includes(c.categoryId)
                              ? open
                              : [...open, c.categoryId],
                          );
                        }}
                      />
                      {children.length > 0 ? (
              <button
                type="button"
                          aria-expanded={expanded}
                          aria-label={
                            expanded
                              ? ar
                                ? `إخفاء تصنيفات ${label}`
                                : `Hide ${label} subcategories`
                              : ar
                                ? `عرض تصنيفات ${label}`
                                : `Show ${label} subcategories`
                          }
                          onClick={() =>
                            setOpenParents((open) =>
                              open.includes(c.categoryId)
                                ? open.filter((id) => id !== c.categoryId)
                                : [...open, c.categoryId],
                            )
                          }
                          className="shop-filter-expand"
                        >
                <ChevronDown
                  className={cn(
                              "size-3.5 transition-transform duration-300 ease-out",
                              expanded && "rotate-180",
                  )}
                            strokeWidth={1.8}
                />
              </button>
                      ) : (
                        <span className="shop-filter-expand-spacer" aria-hidden />
                      )}
                    </div>
              <div
                className={cn(
                  "grid min-w-0 transition-[grid-template-rows] duration-300 ease-out",
                        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="min-w-0 overflow-hidden">
                        <div className="shop-filter-children">
                          {children.map((child) => (
                            <div key={child.id} className="shop-filter-row">
                              <FilterCheck
                                nested
                                checked={category === child.id}
                                label={ar ? child.labelAr : child.label}
                                count={categoryCounts.get(child.id) ?? 0}
                                onToggle={() =>
                                  replaceFilters({
                                    category:
                                      category === child.id ? undefined : child.id,
                                  })
                                }
                              />
                              <span className="shop-filter-expand-spacer" aria-hidden />
                            </div>
                          ))}
                  </div>
                </div>
              </div>
            </div>
                );
              })}
            </FilterCard>

            <FilterCard
              title={ar ? "العلامة" : "Brand"}
              open={brandOpen}
              onToggle={() => setBrandOpen((v) => !v)}
            >
              {brands.map((b) => (
                <FilterCheck
                  key={b.slug}
                  checked={brand === b.slug}
                  label={ar ? b.nameAr : b.name}
                  count={brandCounts.get(b.slug) ?? 0}
                  onToggle={() =>
                    replaceFilters({
                      brand: brand === b.slug ? undefined : b.slug,
                    })
                  }
                />
              ))}
            </FilterCard>

            <FilterCard
              title={ar ? "التوفر" : "Availability"}
              open={availabilityOpen}
              onToggle={() => setAvailabilityOpen((v) => !v)}
            >
              <FilterCheck
                checked={stock.inStock}
                disabled={availabilityCounts.inStock === 0 && !stock.inStock}
                label={ar ? "متوفر" : "In stock"}
                count={availabilityCounts.inStock}
                onToggle={() =>
                  replaceFilters({
                    stock: stockParam(!stock.inStock, stock.outOfStock),
                  })
                }
              />
              <FilterCheck
                checked={stock.outOfStock}
                disabled={availabilityCounts.outOfStock === 0 && !stock.outOfStock}
                label={ar ? "غير متوفر" : "Out of stock"}
                count={availabilityCounts.outOfStock}
                onToggle={() =>
                  replaceFilters({
                    stock: stockParam(stock.inStock, !stock.outOfStock),
                  })
                }
              />
            </FilterCard>

            <FilterCard
              title={ar ? "السعر" : "Price"}
              open={priceOpen}
              onToggle={() => setPriceOpen((v) => !v)}
            >
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="block">
                  <span className="mb-1 block text-[12px] text-[#44583D]/60">
                    {ar ? "من" : "Min"}
                  </span>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="shop-price-field"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] text-[#44583D]/60">
                    {ar ? "إلى" : "Max"}
                  </span>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="shop-price-field"
                  />
                </label>
              </div>
            </FilterCard>

            <div className="lg:hidden">
              <FilterCard
                title={ar ? "عرض" : "Show"}
                open={showOpen}
                onToggle={() => setShowOpen((v) => !v)}
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <FilterCheck
                    key={n}
                    checked={pageSize === n}
                    label={ar ? `${n} في الصفحة` : `${n} per page`}
                    onToggle={() => setPageSize(String(n))}
                  />
                ))}
              </FilterCard>
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setMinPrice("");
                  setMaxPrice("");
                  router.replace("/shop");
                }}
                className="px-2 text-start text-[12px] font-semibold text-[#44583D] hover:text-[#44583D]/70"
              >
                {ar ? "مسح عوامل التصفية" : "Clear filters"}
                      </button>
                    ) : null}
                  </div>
        </aside>

        <div>
          <div className="shop-toolbar mb-5">
            <button
              type="button"
              className="shop-filter-btn lg:hidden"
              aria-expanded={filtersOpen}
              aria-controls="shop-filters"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal className="size-4" strokeWidth={1.8} />
              {ar ? "تصفية" : "Filter"}
            </button>
            {loading || queryLoading ? (
              <InlineMicroSpinner
                label={ar ? "جارٍ تصفية المنتجات" : "Filtering products"}
              />
            ) : (
              <p className="shop-toolbar-count">
                {list.length === 0
                  ? ar
                    ? "لا توجد نتائج"
                    : "Showing 0 results"
                  : ar
                    ? `عرض ${from}–${to} من ${list.length}`
                    : `Showing ${from}–${to} of ${list.length} results`}
              </p>
            )}
            <div className="shop-toolbar-controls">
              <div className="shop-toolbar-control shop-toolbar-show">
                <span>{ar ? "عرض" : "Show"}</span>
                <Select
                  label="Per page"
                  value={String(pageSize)}
                  onChange={setPageSize}
                  triggerClassName="shop-page-size-trigger h-9 rounded-full border-0 px-3 text-xs"
                  options={PAGE_SIZE_OPTIONS.map((n) => ({
                    value: String(n),
                    label: String(n),
                  }))}
                />
                </div>
              <div className="shop-toolbar-control">
                <span>{ar ? "ترتيب حسب" : "Sort by"}</span>
                <Select
                  label="Sort"
                  value={sort}
                  onChange={setSort}
                  triggerClassName="h-9 rounded-full border-0 bg-transparent px-1 text-sm font-medium text-[#44583D] hover:bg-transparent"
                  options={[
                    { value: "featured", label: ar ? "مميز" : "Featured" },
                    { value: "name", label: ar ? "الاسم" : "Name" },
                    { value: "price-asc", label: ar ? "السعر · الأقل" : "Price · Low" },
                    { value: "price-desc", label: ar ? "السعر · الأعلى" : "Price · High" },
                  ]}
                />
              </div>
            </div>
          </div>

          {loading || queryLoading ? (
            <ProductSkeletonGrid count={pageSize} />
          ) : list.length === 0 ? (
            <p className="py-20 text-center text-[#44583D]/60">
              {ar ? "لا توجد منتجات في هذا الاختيار." : "No products in this selection."}
            </p>
          ) : (
            <>
              <div className="shop-product-grid grid grid-cols-2 gap-[15px] md:grid-cols-3 xl:grid-cols-4">
                {pageItems.map((p) => (
                  <ProductCard key={p.slug} product={p} />
                ))}
              </div>
              {totalPages > 1 ? (
                <nav
                  className="mt-10 flex flex-wrap items-center justify-center gap-2"
                  aria-label="Product pages"
                >
                  <Link
                    href={shopHref({
                      ...hrefBase,
                      page: Math.max(1, currentPage - 1),
                    })}
                    aria-disabled={currentPage <= 1}
                    className={cn(
                      "grid size-9 place-items-center rounded-full border border-[#D7C1AA] text-[#44583D] transition-colors",
                      currentPage <= 1
                        ? "pointer-events-none opacity-30"
                        : "hover:bg-[#F6F3EE]",
                    )}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="size-4" strokeWidth={1.6} />
                  </Link>
                  {pages.map((n, i) => {
                    const prev = pages[i - 1];
                    const showGap = prev != null && n - prev > 1;
                    return (
                      <span key={n} className="contents">
                        {showGap ? (
                          <span className="px-1 text-sm text-[#44583D]/50">…</span>
                        ) : null}
                        <Link
                          href={shopHref({ ...hrefBase, page: n })}
                          aria-current={n === currentPage ? "page" : undefined}
                          className={cn(
                            "grid size-9 place-items-center rounded-full text-xs tabular-nums transition-colors",
                            n === currentPage
                              ? "bg-[#44583D] text-[#F6F3EE]"
                              : "border border-[#D7C1AA] text-[#44583D] hover:bg-[#F6F3EE]",
                          )}
                        >
                          {n}
                        </Link>
                      </span>
                    );
                  })}
                  <Link
                    href={shopHref({
                      ...hrefBase,
                      page: Math.min(totalPages, currentPage + 1),
                    })}
                    aria-disabled={currentPage >= totalPages}
                    className={cn(
                      "grid size-9 place-items-center rounded-full border border-[#D7C1AA] text-[#44583D] transition-colors",
                      currentPage >= totalPages
                        ? "pointer-events-none opacity-30"
                        : "hover:bg-[#F6F3EE]",
                    )}
                    aria-label="Next page"
                  >
                    <ChevronRight className="size-4" strokeWidth={1.6} />
                  </Link>
                </nav>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={<SectionLoader label="Loading shop" />}
    >
      <ShopContent />
    </Suspense>
  );
}
