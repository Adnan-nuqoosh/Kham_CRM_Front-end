"use client";

import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties, type FocusEvent } from "react";
import { toast } from "sonner";
import type { UiProduct } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { useCatalog } from "@/lib/catalog-data";
import { t } from "@/lib/i18n";
import { useHydrated, useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

function priceLabel(product: UiProduct, currencyCode: string, ar: boolean) {
  const prices = product.variants
    .map((variant) => variant.price)
    .filter((price) => price > 0);
  const min = prices.length ? Math.min(...prices) : product.priceEgp;
  const max = prices.length ? Math.max(...prices) : product.priceEgp;
  const formatted = formatMoney(min, currencyCode);
  if (max > min) return ar ? `من ${formatted}` : `From ${formatted}`;
  return formatted;
}

export function ProductCard({
  product,
  className,
  style,
  eyebrow,
}: {
  product: UiProduct;
  className?: string;
  style?: CSSProperties;
  eyebrow?: string;
}) {
  const { currencyCode } = useCatalog();
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const wishlist = useShop((s) => s.wishlist);
  const wishlistEnabled = useShop((s) => s.wishlistEnabled);
  const toggleWishlist = useShop((s) => s.toggleWishlist);
  const addToCart = useShop((s) => s.addToCart);
  const copy = t(hydrated ? locale : "en");
  const loved = hydrated && wishlist.includes(product.slug);
  const name = ar ? product.nameAr : product.name;
  const onSale =
    product.compareAtEgp != null && product.compareAtEgp > product.priceEgp;
  const images = useMemo(() => {
    const urls: string[] = [];
    const seen = new Set<string>();
    const push = (url?: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      urls.push(url);
    };
    push(product.image);
    for (const item of product.gallery) push(item.url);
    push(product.hoverImage);
    return urls;
  }, [product.gallery, product.hoverImage, product.image]);
  const hasAltImages = images.length > 1;
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setActiveImage(0);
  }, [product.slug, images]);

  function showAltImages() {
    if (!hasAltImages) return;
    setActiveImage(1);
  }

  function showPrimaryImage() {
    setActiveImage(0);
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      showPrimaryImage();
    }
  }

  useEffect(() => {
    if (activeImage === 0 || images.length < 3) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setActiveImage((current) => {
        const next = current + 1;
        return next >= images.length ? 1 : next;
      });
    }, 1400);
    return () => window.clearInterval(id);
  }, [activeImage, images.length]);

  function handleAddToCart() {
    if (!product.variantId) {
      toast.error("This product isn’t available to add yet.");
      return;
    }
    if (!product.inStock) {
      toast.error("This product is out of stock.");
      return;
    }
    addToCart({
      slug: product.slug,
      variantId: product.variantId,
      productId: product.id,
      name,
      image: product.image,
      unitPrice: product.priceEgp,
      qty: 1,
    });
    toast.success(copy.added);
    window.dispatchEvent(new Event("kham:open-cart"));
  }

  return (
    <article
      className={cn("home-new-featured-card home-new-product-card", className)}
      style={style}
      onMouseEnter={showAltImages}
      onMouseLeave={showPrimaryImage}
      onFocus={showAltImages}
      onBlur={handleBlur}
    >
      <div className="home-new-featured-card-inner">
        <div className="home-new-featured-media-wrap">
          <Link
            href={`/product/${product.slug}`}
            className="home-new-featured-media"
          >
            <span className="home-new-featured-badges">
              {onSale ? (
                <span className="home-new-featured-badge is-sale">
                  {ar ? "تخفيض" : "Sale"}
                </span>
              ) : null}
              {product.isNew ? (
                <span className="home-new-featured-badge is-new">
                  {ar ? "جديد" : "New"}
                </span>
              ) : null}
            </span>
            {images.map((src, index) => (
              <img
                key={`${src}-${index}`}
                src={src}
                alt={index === 0 ? name : ""}
                className={cn(index === activeImage && "is-active")}
                aria-hidden={index === 0 ? undefined : true}
              />
            ))}
          </Link>
          <div className="home-new-featured-actions">
            {wishlistEnabled ? (
              <button
                type="button"
                aria-label={
                  loved
                    ? ar
                      ? "إزالة من المفضلة"
                      : "Remove from wishlist"
                    : ar
                      ? "أضف إلى المفضلة"
                      : "Add to wishlist"
                }
                className={cn("home-new-featured-action", loved && "is-loved")}
                onClick={() => void toggleWishlist(product.slug, product.id)}
              >
                <Heart
                  className="size-4"
                  strokeWidth={1.6}
                  fill={loved ? "currentColor" : "none"}
                />
              </button>
            ) : null}
            <button
              type="button"
              aria-label={copy.add}
              disabled={!product.variantId || !product.inStock}
              className="home-new-featured-action"
              onClick={handleAddToCart}
            >
              <Plus className="size-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>
        <div className="home-new-featured-meta">
          <p className="home-new-featured-cat">
            {product.brandName || product.categoryName || eyebrow}
          </p>
          <Link
            href={`/product/${product.slug}`}
            className="home-new-featured-name"
          >
            {name}
          </Link>
          <p className="home-new-featured-price">
            <span>{priceLabel(product, currencyCode, Boolean(ar))}</span>
            {onSale ? (
              <span className="home-new-featured-compare">
                {formatMoney(product.compareAtEgp!, currencyCode)}
              </span>
            ) : null}
          </p>
        </div>
      </div>
    </article>
  );
}
