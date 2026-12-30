"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Droplets,
  FileText,
  Heart,
  Leaf,
  MessageCircle,
  Minus,
  Plus,
} from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/money";
import {
  friendlyApiError,
  hasLaterPage,
  paginationFromMeta,
  storeApi,
  type StorefrontReviewSummary,
} from "@/lib/api";
import { accountHref } from "@/lib/account-href";
import { useCatalog } from "@/lib/catalog-data";
import { t } from "@/lib/i18n";
import { useShop } from "@/lib/store";
import {
  hasErrors,
  inputClass,
  sanitizeDigits,
  validateReview,
  type FieldErrors,
} from "@/lib/validation";
import { FieldError } from "@/components/field-error";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import {
  ButtonBusy,
  processingLabel,
  SectionLoader,
} from "@/components/section-loaders";
import { StarRating } from "@/components/star-rating";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type ReviewPageResult = {
  data: StorefrontReviewSummary;
  pagination: ReturnType<typeof paginationFromMeta>;
};

const reviewRequests = new Map<string, Promise<ReviewPageResult>>();

function reviewCacheKey(productKey: string, page: number) {
  return `${productKey}:${page}`;
}

function loadReviews(productKey: string, page = 1) {
  const cacheKey = reviewCacheKey(productKey, page);
  const cached = reviewRequests.get(cacheKey);
  if (cached) return cached;
  const request = storeApi
    .productReviews(productKey, { page, per_page: 10 })
    .then((res) => ({
      data: res.data,
      pagination: paginationFromMeta(res.meta),
    }))
    .catch((err) => {
      reviewRequests.delete(cacheKey);
      throw err;
    });
  reviewRequests.set(cacheKey, request);
  return request;
}

function clearReviewCache(productKey: string) {
  for (const key of reviewRequests.keys()) {
    if (key.startsWith(`${productKey}:`)) reviewRequests.delete(key);
  }
}

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <SectionLoader label="Loading product" />
      }
    >
      <ProductPageContent />
    </Suspense>
  );
}

function ProductPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = String(params.slug ?? "");
  const orderItemFromQuery = sanitizeDigits(
    searchParams.get("order_item") ?? "",
    12,
  );
  const {
    getProduct,
    getBrand,
    relatedProducts,
    fetchProduct,
    currencyCode,
  } = useCatalog();
  const [product, setProduct] = useState(() => getProduct(slug));
  const [ready, setReady] = useState(Boolean(getProduct(slug)));
  const [reviews, setReviews] = useState<StorefrontReviewSummary | null>(null);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewLastPage, setReviewLastPage] = useState(1);
  const [reviewMoreBusy, setReviewMoreBusy] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [variantId, setVariantId] = useState<number | null>(null);
  const addToCart = useShop((s) => s.addToCart);
  const toggleWishlist = useShop((s) => s.toggleWishlist);
  const wishlist = useShop((s) => s.wishlist);
  const locale = useShop((s) => s.locale);
  const marketCode = useShop((s) => s.marketCode);
  const token = useShop((s) => s.token);
  const accountsEnabled = useShop((s) => s.customerAccountsEnabled);
  const wishlistEnabled = useShop((s) => s.wishlistEnabled);
  const viewProduct = useShop((s) => s.viewProduct);
  const copy = t(locale);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<
    "description" | "use" | "ingredients" | "reviews"
  >(() => (orderItemFromQuery ? "reviews" : "description"));
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);
  const [reviewErrors, setReviewErrors] = useState<FieldErrors>({});
  const getProductRef = useRef(getProduct);
  const fetchProductRef = useRef(fetchProduct);
  getProductRef.current = getProduct;
  fetchProductRef.current = fetchProduct;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setReady(false);
    setActiveImage(0);
    const cached = getProductRef.current(slug);
    if (cached) {
      setProduct(cached);
      setVariantId(cached.variantId);
      setReady(true);
    }
    void fetchProductRef.current(slug, controller.signal).then((p) => {
      if (cancelled) return;
      if (p) {
        setProduct(p);
        setVariantId(p.variantId);
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [slug, marketCode]);

  useEffect(() => {
    if (product) viewProduct(product.slug);
  }, [product?.slug, viewProduct]);

  useEffect(() => {
    const productKey = product?.slug || (product?.id != null ? String(product.id) : "");
    if (!productKey) return;
    let cancelled = false;
    void loadReviews(productKey, 1)
      .then((result) => {
        if (cancelled) return;
        setReviews(result.data);
        setReviewPage(result.pagination.currentPage);
        setReviewLastPage(result.pagination.lastPage);
      })
      .catch(() => {
        if (!cancelled) setReviews(null);
      });
    return () => {
      cancelled = true;
    };
  }, [product?.id, product?.slug]);

  const linkedOrderItemId = orderItemFromQuery;

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setReviewMsg(null);
    const nextErrors = validateReview({
      orderItemId: linkedOrderItemId,
      rating: reviewRating,
      title: reviewTitle,
      body: reviewBody,
    });
    setReviewErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setReviewMsg("Please fix the highlighted fields.");
      return;
    }
    setReviewBusy(true);
    try {
      await storeApi.submitReview(product.slug || product.id, {
        order_item_id: Number(linkedOrderItemId),
        rating: reviewRating,
        title: reviewTitle.trim() || null,
        body: reviewBody.trim() || null,
      });
      setReviewMsg("Review submitted for moderation. Thank you.");
      setReviewTitle("");
      setReviewBody("");
      setReviewErrors({});
      const productKey = product.slug || String(product.id);
      clearReviewCache(productKey);
    } catch (err) {
      setReviewMsg(
        friendlyApiError(
          err,
          "Could not submit review. You need a delivered purchase item id.",
        ),
      );
    } finally {
      setReviewBusy(false);
    }
  }

  const selectedVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.id === variantId) ??
      product.variants[0] ??
      null
    );
  }, [product, variantId]);

  if (!ready) {
    return (
      <SectionLoader
        label={locale === "ar" ? "جارٍ تحميل المنتج" : "Loading product"}
      />
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <h1 className="font-display text-4xl">Product not found</h1>
        <Link href="/shop" className="mt-6 inline-block">
          <Button>Back to shop</Button>
        </Link>
      </div>
    );
  }

  const brand = getBrand(product.brand);
  const name = locale === "ar" ? product.nameAr : product.name;
  const loved = wishlist.includes(product.slug);
  const related = relatedProducts(product);
  const reviewCount = reviews?.review_count ?? product.reviews ?? 0;
  const productTabs = [
    {
      key: "description" as const,
      label: locale === "ar" ? "الوصف" : "Description",
      icon: FileText,
    },
    {
      key: "use" as const,
      label: locale === "ar" ? "طريقة الاستخدام" : "How to use",
      icon: Droplets,
    },
    {
      key: "ingredients" as const,
      label: locale === "ar" ? "المكوّنات الرئيسية" : "Key Ingredients",
      icon: Leaf,
    },
    {
      key: "reviews" as const,
      label: `${locale === "ar" ? "التقييمات" : "Reviews"} (${reviewCount})`,
      icon: MessageCircle,
    },
  ];
  const gallery = product.gallery.length
    ? product.gallery
    : [{ url: product.image, alt: name }];
  const price = selectedVariant?.price ?? product.priceEgp;
  const compareAt = selectedVariant?.compareAt ?? product.compareAtEgp;
  const inStock = selectedVariant?.inStock ?? product.inStock;
  const canAdd = Boolean(selectedVariant?.id) && inStock;
  const variantDetails = [
    {
      label: locale === "ar" ? "السعة" : "Capacity",
      value: selectedVariant?.capacity,
    },
    {
      label: locale === "ar" ? "الرائحة" : "Scent",
      value: selectedVariant?.scent,
    },
    {
      label: locale === "ar" ? "اللون" : "Color",
      value: selectedVariant?.color,
    },
  ].filter((row) => Boolean(row.value));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>{" "}
        /{" "}
        <Link
          href={`/shop?category=${product.category}`}
          className="hover:text-ink"
        >
          {product.categoryName || product.category}
        </Link>{" "}
        / {name}
      </p>
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl bg-sand">
            <img
              src={gallery[activeImage]?.url || product.image}
              alt={gallery[activeImage]?.alt || name}
              className="aspect-square w-full bg-sand object-cover"
            />
          </div>
          {gallery.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto">
              {gallery.map((img, i) => (
                <button
                  key={`${img.url}-${i}`}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "size-16 shrink-0 overflow-hidden rounded-lg border",
                    i === activeImage ? "border-ink" : "border-border",
                  )}
                >
                  <img
                    src={img.url}
                    alt={img.alt || `${name} ${i + 1}`}
                    className="size-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          {brand && (
            <Link
              href={`/brands/${brand.slug}`}
              className="text-xs uppercase tracking-[0.18em] text-muted hover:text-ink"
            >
              {locale === "ar" ? brand.nameAr : brand.name}
            </Link>
          )}
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">{name}</h1>
          <div className="mt-3 flex items-center gap-3">
            {reviews?.average_rating ? (
              <StarRating
                rating={reviews.average_rating}
                count={reviews.review_count}
              />
            ) : product.rating > 0 ? (
              <StarRating rating={product.rating} count={product.reviews} />
            ) : null}
            {!inStock ? (
              <span className="text-xs uppercase tracking-[0.14em] text-muted">
                Out of stock
              </span>
            ) : null}
          </div>
          <p className="mt-4 font-display text-2xl tabular-nums">
            {formatMoney(price, currencyCode)}
            {compareAt ? (
              <span className="ms-3 text-lg text-muted line-through">
                {formatMoney(compareAt, currencyCode)}
              </span>
            ) : null}
          </p>
          {product.shortDescription ? (
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/80">
              {product.shortDescription}
            </p>
          ) : (
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-ink/80">
              {locale === "ar" ? product.descriptionAr : product.description}
            </p>
          )}

          {variantDetails.length ? (
            <dl className="mt-6 grid max-w-xs gap-3">
              {variantDetails.map((row) => (
                <div key={row.label}>
                  <dt className="text-[11px] uppercase tracking-[0.16em] text-muted">
                    {row.label}
                  </dt>
                  <dd className="mt-1 text-sm text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {product.variants.length > 1 ? (
            <div className="mt-6 max-w-xs">
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted">
                Size / variant
              </p>
              <Select
                label="Variant"
                fullWidth
                className="mt-2"
                value={String(selectedVariant?.id ?? "")}
                onChange={(v) => setVariantId(Number(v))}
                options={product.variants.map((v) => ({
                  value: String(v.id),
                  label: `${v.title || `Variant ${v.id}`}${
                    v.inStock ? "" : " — out of stock"
                  }`,
                }))}
              />
            </div>
          ) : product.size && !variantDetails.some((row) => row.value === product.size) ? (
            <p className="mt-4 text-xs text-muted">{product.size}</p>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-border">
              <button
                type="button"
                className="grid size-11 place-items-center"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-8 text-center tabular-nums">{qty}</span>
              <button
                type="button"
                className="grid size-11 place-items-center"
                onClick={() => setQty((q) => q + 1)}
              >
                <Plus className="size-3.5" />
              </button>
            </div>
            <button
              type="button"
              disabled={!canAdd}
              className="kham-cta inline-flex h-11 items-center justify-center rounded-full px-6 text-xs font-semibold uppercase tracking-[0.16em] disabled:pointer-events-none disabled:opacity-50"
              onClick={() => {
                if (!selectedVariant?.id) {
                  toast.error("This product has no sellable variant yet.");
                  return;
                }
                if (!selectedVariant.inStock) {
                  toast.error("This variant is out of stock.");
                  return;
                }
                addToCart({
                  slug: product.slug,
                  variantId: selectedVariant.id,
                  productId: product.id,
                  name: selectedVariant.title
                    ? `${name} — ${selectedVariant.title}`
                    : name,
                  image: product.image,
                  unitPrice: selectedVariant.price,
                  qty,
                });
                toast.success(copy.added);
                window.dispatchEvent(new Event("kham:open-cart"));
              }}
            >
              {!selectedVariant
                ? "Unavailable"
                : !inStock
                  ? "Out of stock"
                  : copy.add}
            </button>
            {wishlistEnabled ? (
              <button
                type="button"
                aria-label="Wishlist"
                onClick={() => void toggleWishlist(product.slug, product.id)}
                className={cn(
                  "grid size-11 place-items-center rounded-full border border-border",
                  loved && "bg-olive text-cream",
                )}
              >
                <Heart className={cn("size-4", loved && "fill-current")} strokeWidth={1.4} />
              </button>
            ) : null}
          </div>
        </div>
      </div>
      <section className="product-tabs">
        <div className="product-tabs-bar" role="tablist" aria-label={locale === "ar" ? "تفاصيل المنتج" : "Product details"}>
          {productTabs.map((item) => {
            const Icon = item.icon;
            const selected = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.key)}
                className={cn("product-tab", selected && "is-active")}
              >
                <Icon strokeWidth={1.6} />
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="product-tabs-panel" role="tabpanel">
          {tab === "description" ? (
            <div className="space-y-4 text-sm leading-relaxed">
              <p>
                {locale === "ar" ? product.descriptionAr : product.description}
              </p>
            </div>
          ) : null}
          {tab === "use" ? (
            <p className="text-sm leading-relaxed">{product.howTo || "—"}</p>
          ) : null}
          {tab === "ingredients" ? (
            product.linkedIngredients.length > 0 ? (
              <ul className="space-y-3 text-sm leading-relaxed">
                {product.linkedIngredients.map((ing) => (
                  <li key={ing.id}>
                    <Link
                      href={`/ingredients/${ing.slug}`}
                      className="font-medium text-[#44583D] underline-offset-2 hover:underline"
                    >
                      {ing.name}
                    </Link>
                    {ing.description ? (
                      <p className="mt-1 text-[#44583D]/75">{ing.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed">
                {product.ingredients.length
                  ? product.ingredients.join(", ")
                  : "—"}
              </p>
            )
          ) : null}
          {tab === "reviews" ? (
            <div>
              {reviews && reviews.reviews.length > 0 ? (
                <ul className="space-y-5">
                  {reviews.reviews.map((r) => (
                    <li key={r.id} className="border-b border-[#d7c1aa]/70 pb-5">
                      <div className="flex items-center gap-3">
                        <StarRating rating={r.rating} />
                        <span className="text-xs text-[#44583D]/70">
                          {r.reviewer_name}
                          {r.verified_purchase ? " · Verified" : ""}
                        </span>
                      </div>
                      {r.title ? (
                        <p className="mt-2 text-sm font-medium">{r.title}</p>
                      ) : null}
                      {r.body ? (
                        <p className="mt-1 text-sm text-[#44583D]/80">{r.body}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#44583D]/75">
                  {locale === "ar" ? "لا توجد تقييمات بعد." : "No reviews yet."}
                </p>
              )}
              {hasLaterPage({
                currentPage: reviewPage,
                lastPage: reviewLastPage,
                perPage: 10,
                total: reviews?.review_count ?? 0,
              }) ? (
                <button
                  type="button"
                  className="mt-6 text-sm underline underline-offset-4"
                  disabled={reviewMoreBusy}
                  onClick={() => {
                    const productKey =
                      product.slug || String(product.id);
                    const nextPage = reviewPage + 1;
                    setReviewMoreBusy(true);
                    void loadReviews(productKey, nextPage)
                      .then((result) => {
                        setReviews((prev) => ({
                          ...result.data,
                          reviews: [
                            ...(prev?.reviews ?? []),
                            ...result.data.reviews.filter(
                              (review) =>
                                !(prev?.reviews ?? []).some(
                                  (existing) => existing.id === review.id,
                                ),
                            ),
                          ],
                        }));
                        setReviewPage(result.pagination.currentPage || nextPage);
                        setReviewLastPage(result.pagination.lastPage);
                      })
                      .catch(() => {
                        /* keep the reviews already shown */
                      })
                      .finally(() => setReviewMoreBusy(false));
                  }}
                >
                  {reviewMoreBusy
                    ? locale === "ar"
                      ? "جارٍ التحميل…"
                      : "Loading…"
                    : locale === "ar"
                      ? "المزيد من التقييمات"
                      : "Load more reviews"}
                </button>
              ) : null}

              {token && accountsEnabled ? (
                linkedOrderItemId ? (
                <form
                  onSubmit={submitReview}
                  noValidate
                  className="mt-10 max-w-2xl space-y-3 border-t border-[#d7c1aa]/70 pt-8"
                >
                  <h3 className="font-display text-2xl text-[#44583D]">
                    {locale === "ar" ? "اكتب تقييماً" : "Write a review"}
                  </h3>
                  <p className="text-xs text-[#44583D]/70">
                    {locale === "ar"
                      ? "هذا التقييم مرتبط بعملية شراء تم تسليمها."
                      : "This review is linked to your delivered purchase."}
                  </p>
                  <FieldError message={reviewErrors.orderItemId} />
                  <label className="block text-xs uppercase tracking-[0.16em] text-[#44583D]/70">
                    Rating
                    <Select
                      label="Rating"
                      fullWidth
                      className="mt-2"
                      value={String(reviewRating)}
                      onChange={(v) => {
                        setReviewRating(Number(v));
                        setReviewErrors((prev) => {
                          const next = { ...prev };
                          delete next.rating;
                          return next;
                        });
                      }}
                      options={[5, 4, 3, 2, 1].map((n) => ({
                        value: String(n),
                        label: `${n} stars`,
                      }))}
                    />
                    <FieldError message={reviewErrors.rating} />
                  </label>
                  <label className="block text-xs uppercase tracking-[0.16em] text-[#44583D]/70">
                    Title
                    <input
                      value={reviewTitle}
                      onChange={(e) => {
                        setReviewTitle(e.target.value);
                        setReviewErrors((prev) => {
                          const next = { ...prev };
                          delete next.title;
                          return next;
                        });
                      }}
                      maxLength={150}
                      aria-invalid={Boolean(reviewErrors.title)}
                      className={inputClass(
                        Boolean(reviewErrors.title),
                        "mt-2 h-11 w-full rounded-full border border-border bg-white px-4 text-sm outline-none",
                      )}
                    />
                    <FieldError message={reviewErrors.title} />
                  </label>
                  <label className="block text-xs uppercase tracking-[0.16em] text-[#44583D]/70">
                    Review
                    <textarea
                      value={reviewBody}
                      onChange={(e) => {
                        setReviewBody(e.target.value);
                        setReviewErrors((prev) => {
                          const next = { ...prev };
                          delete next.body;
                          return next;
                        });
                      }}
                      rows={4}
                      maxLength={3000}
                      aria-invalid={Boolean(reviewErrors.body)}
                      className={inputClass(
                        Boolean(reviewErrors.body),
                        "mt-2 w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none",
                      )}
                    />
                    <FieldError message={reviewErrors.body} />
                  </label>
                  {reviewMsg ? (
                    <p className="rounded-xl bg-white px-4 py-3 text-sm">{reviewMsg}</p>
                  ) : null}
                  <Button
                    type="submit"
                    className={reviewBusy ? "is-processing" : undefined}
                    disabled={reviewBusy}
                  >
                    {reviewBusy ? (
                      <ButtonBusy label={processingLabel(locale === "ar")} />
                    ) : (
                      "Submit review"
                    )}
                  </Button>
                </form>
                ) : (
                  <p className="mt-8 text-sm text-[#44583D]/75">
                    {locale === "ar" ? (
                      <>
                        لكتابة تقييم، افتح طلباً تم تسليمه ثم اختر{" "}
                        <Link
                          href={accountHref("orders")}
                          className="underline underline-offset-4"
                        >
                          اكتب تقييماً
                        </Link>{" "}
                        بجانب المنتج.
                      </>
                    ) : (
                      <>
                        To review this product, open a delivered order and
                        choose{" "}
                        <Link
                          href={accountHref("orders")}
                          className="underline underline-offset-4"
                        >
                          Write a review
                        </Link>{" "}
                        next to the item.
                      </>
                    )}
                  </p>
                )
              ) : accountsEnabled ? (
                <p className="mt-8 text-sm text-[#44583D]/75">
                  <button
                    type="button"
                    className="underline underline-offset-4"
                    onClick={() =>
                      window.dispatchEvent(new Event("kham:open-signin"))
                    }
                  >
                    Sign in
                  </button>{" "}
                  to review a delivered purchase.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
      {related.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-display text-3xl">You may also like</h2>
          <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
