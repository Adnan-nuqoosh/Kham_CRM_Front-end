"use client";

import Link from "next/link";
import { Minus, Plus, Trash2, Truck } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { useCatalog } from "@/lib/catalog-data";
import { t } from "@/lib/i18n";
import { cartTotal, useShop } from "@/lib/store";
import { useCartShipping } from "@/lib/use-cart-shipping";
import { ShopHeroBanner } from "@/components/shop-hero-banner";

export default function CartPage() {
  const cart = useShop((s) => s.cart);
  const setQty = useShop((s) => s.setQty);
  const removeFromCart = useShop((s) => s.removeFromCart);
  const locale = useShop((s) => s.locale);
  const { currencyCode } = useCatalog();
  const copy = t(locale);
  const ar = locale === "ar";
  const total = cartTotal(cart);
  const shipping = useCartShipping(cart);
  const title = ar ? "السلة" : "Cart";

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={title}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: title },
        ]}
      />

      {cart.length === 0 ? (
        <div className="cart-empty">
          <p>{copy.emptyBag}</p>
          <Link href="/shop" className="kham-cta cart-continue">
            {copy.continue}
          </Link>
        </div>
      ) : (
        <>
          <div className="cart-ship">
            <p>{shipping.message}</p>
            {shipping.showProgress ? (
              <div className="cart-ship-track" aria-hidden>
                <span style={{ width: `${shipping.progress}%` }} />
                <Truck className="cart-ship-truck" strokeWidth={1.6} />
              </div>
            ) : null}
            <div className="cart-ship-meta">
              <span>
                {ar ? "الإجمالي:" : "Total:"} {formatMoney(total, currencyCode)}
              </span>
              <span>
                {shipping.unlocked
                  ? ar
                    ? "توصيل مجاني"
                    : "Free shipping"
                  : ar
                    ? "التوصيل"
                    : "Delivery"}
              </span>
            </div>
          </div>

          <div className="cart-layout">
            <section className="cart-panel">
              <div className="cart-table-head">
                <span>{ar ? "المنتج" : "Product"}</span>
                <span>{ar ? "الكمية" : "Quantity"}</span>
                <span>{ar ? "السعر الإجمالي" : "Total price"}</span>
              </div>
              <ul>
                {cart.map((line) => (
                  <li key={line.variantId} className="cart-line">
                    <div className="cart-line-product">
                      <Link
                        href={`/product/${line.slug}`}
                        className="cart-line-image"
                      >
                        <img src={line.image} alt="" />
                      </Link>
                      <div className="min-w-0">
                        <Link
                          href={`/product/${line.slug}`}
                          className="cart-line-name"
                        >
                          {line.name}
                        </Link>
                        <p className="cart-line-unit">
                          {formatMoney(line.unitPrice, currencyCode)}{" "}
                          {ar ? "للقطعة" : "each"}
                        </p>
                      </div>
                    </div>
                    <div className="cart-qty">
                      <button
                        type="button"
                        aria-label={ar ? "إنقاص الكمية" : "Decrease quantity"}
                        onClick={() => setQty(line.variantId, line.qty - 1)}
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span>{line.qty}</span>
                      <button
                        type="button"
                        aria-label={ar ? "زيادة الكمية" : "Increase quantity"}
                        onClick={() => setQty(line.variantId, line.qty + 1)}
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <div className="cart-line-total">
                      <p>{formatMoney(line.unitPrice * line.qty, currencyCode)}</p>
                      <button
                        type="button"
                        aria-label={ar ? "إزالة" : "Remove"}
                        onClick={() => removeFromCart(line.variantId)}
                      >
                        <Trash2 className="size-4" strokeWidth={1.6} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="cart-panel-foot">
                <Link href="/shop" className="kham-cta cart-continue">
                  {copy.continue}
                </Link>
              </div>
            </section>

            <aside className="cart-summary">
              <div className="cart-summary-row">
                <span>{copy.subtotal}</span>
                <span>{formatMoney(total, currencyCode)}</span>
              </div>
              <p className="cart-summary-note">{shipping.message}</p>
              <Link href="/checkout" className="kham-cta cart-checkout">
                {copy.checkout}
              </Link>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
