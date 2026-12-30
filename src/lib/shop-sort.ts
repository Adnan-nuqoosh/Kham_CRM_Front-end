export type StorefrontProductSort =
  | "newest"
  | "name"
  | "price_asc"
  | "price_desc";

export function mapShopSort(sort?: string | null): StorefrontProductSort {
  if (sort === "name") return "name";
  if (sort === "price-asc" || sort === "price_asc") return "price_asc";
  if (sort === "price-desc" || sort === "price_desc") return "price_desc";
  return "newest";
}
