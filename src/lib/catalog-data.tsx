"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  mapBrand,
  mapCategory,
  mapIngredient,
  mapProduct,
  mapRitual,
  productMatchesQuery,
  friendlyApiError,
  storeApi,
  type StorefrontBrand,
  type StorefrontProduct,
  type UiBrand,
  type UiCategory,
  type UiIngredient,
  type UiProduct,
  type UiRitual,
} from "@/lib/api";
import { setStoreLocale } from "@/lib/api/client";
import { productMatchesCategoryFilter } from "@/lib/category-filter";
import { getStoreMarketByCode, resolveMarketId } from "@/lib/markets";
import { useShop } from "@/lib/store";

type CatalogState = {
  loading: boolean;
  ingredientsReady: boolean;
  ritualsReady: boolean;
  error: string | null;
  market: string;
  marketId: number;
  currencyCode: string;
  categories: UiCategory[];
  brands: UiBrand[];
  products: UiProduct[];
  ingredients: UiIngredient[];
  rituals: UiRitual[];
  reload: () => void;
  getProduct: (slug: string) => UiProduct | undefined;
  getBrand: (slug: string) => UiBrand | undefined;
  getIngredient: (slug: string) => UiIngredient | undefined;
  productsByBrand: (slug: string) => UiProduct[];
  productsByCategory: (slug: string) => UiProduct[];
  relatedProducts: (product: UiProduct, n?: number) => UiProduct[];
  searchProducts: (q: string) => UiProduct[];
  fetchProduct: (slug: string, signal?: AbortSignal) => Promise<UiProduct | null>;
};

type CatalogPayload = {
  market: string;
  marketId: number;
  currencyCode: string;
  brands: UiBrand[];
  categories: UiCategory[];
  products: UiProduct[];
};

const CatalogContext = createContext<CatalogState | null>(null);
const catalogRequests = new Map<string, Promise<CatalogPayload>>();
const ingredientRequests = new Map<string, Promise<UiIngredient[]>>();
const ritualRequests = new Map<string, Promise<UiRitual[]>>();
const productRequests = new Map<string, Promise<StorefrontProduct>>();
const productResults = new Map<string, StorefrontProduct>();

function attachBrandFields(
  products: StorefrontProduct[],
  brands: StorefrontBrand[],
): StorefrontProduct[] {
  const byId = new Map(brands.map((brand) => [brand.id, brand]));
  return products.map((product) => {
    if (product.brand_slug && product.brand_name) return product;
    const brand =
      product.brand_id != null ? byId.get(product.brand_id) : undefined;
    if (!brand) return product;
    return {
      ...product,
      brand_slug: product.brand_slug || brand.slug,
      brand_name: product.brand_name || brand.name,
    };
  });
}

function catalogKey(marketCode: string, locale: "en" | "ar") {
  return `${marketCode}|${locale}`;
}

function loadCatalog(marketCode: string, locale: "en" | "ar") {
  const key = catalogKey(marketCode, locale);
  const cached = catalogRequests.get(key);
  if (cached) return cached;

  const request = (async () => {
    setStoreLocale(locale);
    const mid = resolveMarketId(marketCode);
    const meta = getStoreMarketByCode(marketCode);
    const [brandList, categoryList, productList] = await Promise.all([
      storeApi.allBrands(),
      storeApi.allCategories().catch(() => [] as never[]),
      storeApi.allProducts(mid),
    ]);

    const mapped = attachBrandFields(productList, brandList).map(mapProduct);
    return {
      market: meta.code,
      marketId: mid,
      currencyCode: productList[0]?.currency_code || meta.currencyCode,
      brands: brandList.map(mapBrand),
      categories: categoryList.map(mapCategory),
      products: mapped,
    } satisfies CatalogPayload;
  })().catch((err) => {
    catalogRequests.delete(key);
    throw err;
  });

  catalogRequests.set(key, request);
  return request;
}

function loadIngredients(locale: "en" | "ar") {
  const cached = ingredientRequests.get(locale);
  if (cached) return cached;
  const request = storeApi
    .allIngredients()
    .then((rows) => rows.map(mapIngredient))
    .catch(() => [] as UiIngredient[]);
  ingredientRequests.set(locale, request);
  return request;
}

function loadRituals(locale: "en" | "ar") {
  const cached = ritualRequests.get(locale);
  if (cached) return cached;
  const request = storeApi
    .allRituals()
    .then((rows) => rows.map(mapRitual))
    .catch(() => [] as UiRitual[]);
  ritualRequests.set(locale, request);
  return request;
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const marketCode = useShop((s) => s.marketCode);
  const locale = useShop((s) => s.locale);
  const pathname = usePathname();
  const needsRituals = pathname === "/rituals";
  const apiLocale = locale === "ar" ? "ar" : "en";
  const [loading, setLoading] = useState(true);
  const [ingredientsReady, setIngredientsReady] = useState(false);
  const [ritualsReady, setRitualsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [market, setMarket] = useState(marketCode);
  const [marketId, setMarketId] = useState(() => resolveMarketId(marketCode));
  const [currencyCode, setCurrencyCode] = useState(
    () => getStoreMarketByCode(marketCode).currencyCode,
  );
  const [categories, setCategories] = useState<UiCategory[]>([]);
  const [brands, setBrands] = useState<UiBrand[]>([]);
  const [products, setProducts] = useState<UiProduct[]>([]);
  const [ingredients, setIngredients] = useState<UiIngredient[]>([]);
  const [rituals, setRituals] = useState<UiRitual[]>([]);
  const [productCache, setProductCache] = useState<Record<string, UiProduct>>(
    {},
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setProductCache({});

    void loadCatalog(marketCode, apiLocale)
      .then((payload) => {
        if (cancelled) return;
        setMarket(payload.market);
        setMarketId(payload.marketId);
        setCurrencyCode(payload.currencyCode);
        setBrands(payload.brands);
        setCategories(payload.categories);
        setProducts(payload.products);
        setProductCache(() => {
          const next: Record<string, UiProduct> = {};
          for (const product of payload.products) next[product.slug] = product;
          return next;
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          friendlyApiError(
            err,
            "We couldn’t load the collection. Please refresh and try again.",
          ),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tick, marketCode, apiLocale]);

  useEffect(() => {
    let cancelled = false;
    setIngredientsReady(false);
    void loadIngredients(apiLocale).then((rows) => {
      if (cancelled) return;
      setIngredients(rows);
      setIngredientsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [tick, apiLocale]);

  useEffect(() => {
    if (!needsRituals) return;
    let cancelled = false;
    setRitualsReady(false);
    void loadRituals(apiLocale).then((rows) => {
      if (cancelled) return;
      setRituals(rows);
      setRitualsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [needsRituals, tick, apiLocale]);

  const getProduct = useCallback(
    (slug: string) => productCache[slug] || products.find((p) => p.slug === slug),
    [productCache, products],
  );

  const getBrand = useCallback(
    (slug: string) => brands.find((b) => b.slug === slug),
    [brands],
  );

  const getIngredient = useCallback(
    (slug: string) => ingredients.find((i) => i.slug === slug),
    [ingredients],
  );

  const productsByBrand = useCallback(
    (slug: string) => products.filter((p) => p.brand === slug),
    [products],
  );

  const productsByCategory = useCallback(
    (slug: string) =>
      products.filter((p) =>
        productMatchesCategoryFilter(p.category, slug, categories),
      ),
    [products, categories],
  );

  const relatedProducts = useCallback(
    (product: UiProduct, n = 4) => {
      const sameBrand = products.filter(
        (p) => p.slug !== product.slug && p.brand && p.brand === product.brand,
      );
      const rest = products.filter(
        (p) => p.slug !== product.slug && p.brand !== product.brand,
      );
      return [...sameBrand, ...rest].slice(0, n);
    },
    [products],
  );

  const searchProducts = useCallback(
    (q: string) => {
      const s = q.trim();
      if (!s) return [];
      return products.filter((p) => productMatchesQuery(p, s));
    },
    [products],
  );

  const fetchProduct = useCallback(
    async (slug: string, signal?: AbortSignal) => {
      const mid = resolveMarketId(marketCode);
      try {
        const key = `${slug}|${mid}|${apiLocale}`;
        let raw = productResults.get(key);
        if (!raw) {
          let pending = productRequests.get(key);
          if (!pending) {
            pending = storeApi
              .productBySlug(slug, mid)
              .then((res) => {
                productResults.set(key, res.data);
                return res.data;
              })
              .finally(() => {
                productRequests.delete(key);
              });
            productRequests.set(key, pending);
          }
          raw = await pending;
        }
        if (!raw) return null;
        let product = raw;
        if (
          (!product.brand_slug || !product.brand_name) &&
          product.brand_id != null
        ) {
          const brand = brands.find((item) => item.id === product.brand_id);
          if (brand) {
            product = {
              ...product,
              brand_slug: product.brand_slug || brand.slug,
              brand_name: product.brand_name || brand.name,
            };
          }
        }
        if (signal?.aborted) return null;
        const mapped = mapProduct(product);
        const unchanged = (current?: UiProduct) =>
          current != null && JSON.stringify(current) === JSON.stringify(mapped);
        setProductCache((prev) => {
          if (unchanged(prev[slug])) return prev;
          return { ...prev, [slug]: mapped };
        });
        setProducts((prev) => {
          const i = prev.findIndex((p) => p.slug === slug);
          if (i >= 0 && unchanged(prev[i])) return prev;
          if (i < 0) return [...prev, mapped];
          const next = [...prev];
          next[i] = mapped;
          return next;
        });
        if (product.currency_code) {
          setCurrencyCode((current) =>
            current === product.currency_code ? current : product.currency_code!,
          );
        }
        return mapped;
      } catch {
        return null;
      }
    },
    [apiLocale, brands, marketCode],
  );

  const value = useMemo<CatalogState>(
    () => ({
      loading,
      ingredientsReady,
      ritualsReady,
      error,
      market,
      marketId,
      currencyCode,
      categories,
      brands,
      products,
      ingredients,
      rituals,
      reload: () => {
        const key = catalogKey(marketCode, apiLocale);
        catalogRequests.delete(key);
        ingredientRequests.delete(apiLocale);
        ritualRequests.delete(apiLocale);
        for (const productKey of productResults.keys()) {
          if (productKey.endsWith(`|${apiLocale}`)) {
            productResults.delete(productKey);
          }
        }
        setTick((t) => t + 1);
      },
      getProduct,
      getBrand,
      getIngredient,
      productsByBrand,
      productsByCategory,
      relatedProducts,
      searchProducts,
      fetchProduct,
    }),
    [
      loading,
      ingredientsReady,
      ritualsReady,
      error,
      market,
      marketId,
      currencyCode,
      categories,
      brands,
      products,
      ingredients,
      rituals,
      marketCode,
      apiLocale,
      getProduct,
      getBrand,
      getIngredient,
      productsByBrand,
      productsByCategory,
      relatedProducts,
      searchProducts,
      fetchProduct,
    ],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error("useCatalog must be used within CatalogProvider");
  }
  return ctx;
}
