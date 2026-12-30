export type PaginationInfo = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

function asPositiveInt(value: unknown, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/** Orders use `meta.pagination`; product reviews return page fields on `meta`. */
export function paginationFromMeta(
  meta: Record<string, unknown> | undefined | null,
): PaginationInfo {
  const nested = asRecord(meta?.pagination);
  const src = nested ?? asRecord(meta) ?? {};
  return {
    currentPage: asPositiveInt(src.current_page, 1),
    lastPage: asPositiveInt(src.last_page, 1),
    perPage: asPositiveInt(src.per_page, 0),
    total: Number.isFinite(Number(src.total)) ? Number(src.total) : 0,
  };
}

export function hasLaterPage(pagination: PaginationInfo) {
  return pagination.currentPage < pagination.lastPage;
}
