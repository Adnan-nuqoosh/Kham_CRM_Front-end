export type CategoryFilterNode = {
  id?: string;
  slug: string;
  categoryId: number;
  parentId: number | null;
};

function matchesSlug(category: CategoryFilterNode, selected: string) {
  return category.slug === selected || category.id === selected;
}

/** Selected category slug plus every descendant, using `parent_id`. */
export function categorySlugsForFilter(
  categories: CategoryFilterNode[],
  selected?: string | null,
): string[] {
  const slug = String(selected ?? "").trim();
  if (!slug) return [];

  const root = categories.find((category) => matchesSlug(category, slug));
  if (!root) return [slug];

  const ids = new Set<number>([root.categoryId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const category of categories) {
      if (
        category.parentId != null &&
        ids.has(category.parentId) &&
        !ids.has(category.categoryId)
      ) {
        ids.add(category.categoryId);
        grew = true;
      }
    }
  }

  const slugs = categories
    .filter((category) => ids.has(category.categoryId))
    .map((category) => category.slug)
    .filter(Boolean);

  return slugs.length > 0 ? slugs : [root.slug];
}

export function productMatchesCategoryFilter(
  productCategory: string | null | undefined,
  selected: string | null | undefined,
  categories: CategoryFilterNode[],
) {
  if (!selected) return true;
  return categorySlugsForFilter(categories, selected).includes(
    String(productCategory ?? ""),
  );
}
