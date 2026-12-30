import { mapProduct, storeApi, type StorefrontProduct, type UiProduct } from "@/lib/api";
import {
  categorySlugsForFilter,
  type CategoryFilterNode,
} from "@/lib/category-filter";
import { mapShopSort } from "@/lib/shop-sort";

export { mapShopSort };

function mergeProducts(lists: StorefrontProduct[][]) {
  const seen = new Set<string>();
  const merged: StorefrontProduct[] = [];
  for (const list of lists) {
    for (const product of list) {
      const key = product.slug || String(product.id);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(product);
    }
  }
  return merged;
}

export async function fetchStorefrontProducts(opts: {
  marketId: number;
  search?: string;
  brand?: string;
  category?: string;
  sort?: string | null;
  categories?: CategoryFilterNode[];
}): Promise<UiProduct[]> {
  const search = opts.search?.trim() || undefined;
  const brand = opts.brand?.trim() || undefined;
  const sort = mapShopSort(opts.sort);
  const categorySlugs = categorySlugsForFilter(
    opts.categories ?? [],
    opts.category,
  );
  const base = {
    market: opts.marketId,
    search,
    brand,
    sort,
    per_page: 100,
  };

  const lists =
    categorySlugs.length === 0
      ? [await storeApi.queryProducts(base)]
      : await Promise.all(
          categorySlugs.map((category) =>
            storeApi.queryProducts({ ...base, category }),
          ),
        );

  return mergeProducts(lists).map(mapProduct);
}
