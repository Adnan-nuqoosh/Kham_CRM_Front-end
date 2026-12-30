"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  friendlyApiError,
  mediaUrl,
  storeApi,
  type StorefrontOrderDetail,
  type StorefrontOrderItem,
} from "@/lib/api";
import { accountHref } from "@/lib/account-href";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";
import { rememberPendingPayment } from "@/lib/pending-payment";
import { useShop } from "@/lib/store";
import { SectionLoader } from "@/components/section-loaders";

function firstImageUrl(value: unknown): string {
  if (typeof value === "string") return value.trim();
  return "";
}

function itemImage(item: StorefrontOrderItem): string | null {
  const candidates = [
    item.image_url,
    item.product_image_url,
    item.image,
    item.product?.image_url,
    item.media?.[0]?.url,
    item.product?.media?.[0]?.url,
  ];
  for (const candidate of candidates) {
    const url = mediaUrl(firstImageUrl(candidate));
    if (!url) continue;
    if (url.includes("placeholder.svg")) continue;
    return url;
  }
  return null;
}

function OrderItemThumb({
  src,
  href,
}: {
  src: string;
  href: string | null;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const image = (
    <img
      src={src}
      alt=""
      onError={() => {
        setFailed(true);
      }}
    />
  );
  if (href) {
    return (
      <Link href={href} className="account-item-image">
        {image}
      </Link>
    );
  }
  return <span className="account-item-image">{image}</span>;
}

function statusValue(value: unknown) {
  if (typeof value === "string") return value.toLowerCase();
  if (value && typeof value === "object" && "value" in value) {
    const nested = (value as { value?: unknown }).value;
    return typeof nested === "string" ? nested.toLowerCase() : "";
  }
  return "";
}

function canReviewOrder(order: StorefrontOrderDetail) {
  return statusValue(order.status) === "delivered";
}

function reviewHref(item: StorefrontOrderItem) {
  if (item.id == null || item.id < 1) return null;
  const productKey =
    item.product_slug ||
    (item.product_id != null ? String(item.product_id) : "");
  if (!productKey) return null;
  return `/product/${encodeURIComponent(productKey)}?order_item=${item.id}`;
}

export function AccountOrderDetail({
  orderNumber,
  ar,
}: {
  orderNumber: string;
  ar: boolean;
}) {
  const token = useShop((s) => s.token);
  const [order, setOrder] = useState<StorefrontOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !orderNumber) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void storeApi
      .order(orderNumber)
      .then((res) => {
        if (cancelled) return;
        setOrder(res.data);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(friendlyApiError(err, "Could not load this order."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, orderNumber]);

  if (loading) {
    return <SectionLoader label={ar ? "جارٍ تحميل الطلب" : "Loading order"} />;
  }

  if (error || !order) {
    return (
      <section className="account-panel">
        <h2>{ar ? "الطلب" : "Order"}</h2>
        <p className="account-muted">
          {error || (ar ? "الطلب غير موجود." : "Order not found.")}
        </p>
        <div className="account-form-actions">
          <Link href={accountHref("orders")} className="kham-cta account-save">
            {ar ? "العودة إلى الطلبات" : "Back to orders"}
          </Link>
        </div>
      </section>
    );
  }

  return <OrderDetailBody order={order} ar={ar} />;
}

function OrderDetailBody({
  order,
  ar,
}: {
  order: StorefrontOrderDetail;
  ar: boolean;
}) {
  const currency = order.currency_code || "EGP";
  const items = Array.isArray(order.items) ? order.items : [];
  const delivered = canReviewOrder(order);
  const recovery = order.payment_recovery;
  const paymentUrl =
    recovery?.can_resume_payment && recovery.payment_url
      ? recovery.payment_url
      : null;

  return (
    <>
      {paymentUrl ? (
        <div className="account-alert is-action">
          <p>
            {ar
              ? "الدفع ما زال معلقاً. أكمل الدفع لإنهاء هذا الطلب."
              : "Payment is still pending. Continue to complete this order."}
          </p>
          <button
            type="button"
            className="kham-cta cart-continue"
            onClick={() => {
              rememberPendingPayment(order.order_number, paymentUrl);
              window.location.assign(paymentUrl);
            }}
          >
            {ar ? "إكمال الدفع" : "Complete payment"}
          </button>
        </div>
      ) : recovery?.requires_reconciliation ? (
        <p className="account-alert">
          {ar
            ? "بدء الدفع يحتاج إلى مراجعة. تواصل مع الدعم قبل بدء دفعة أخرى لهذا الطلب."
            : "Payment initiation needs reconciliation. Contact support before starting another payment for this order."}
        </p>
      ) : null}

      <div className="account-detail">
        <section className="account-panel">
          <h2>{order.order_number || (ar ? "الطلب" : "Order")}</h2>
          <p className="account-muted">
            {[
              orderStatusLabel(order.status, ar),
              orderStatusLabel(order.payment_status, ar),
              orderStatusLabel(order.fulfillment_status, ar),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h3 className="account-detail-subhead">{ar ? "المنتجات" : "Items"}</h3>
          {items.length > 0 ? (
            <ul className="account-items">
              {items.map((item, i) => {
                const name = String(
                  item.product_name ?? item.name ?? (ar ? "منتج" : "Item"),
                );
                const href = item.product_slug
                  ? `/product/${item.product_slug}`
                  : item.product_id != null
                    ? `/product/${item.product_id}`
                    : null;
                const writeReviewHref = delivered ? reviewHref(item) : null;
                const imageSrc = itemImage(item);
                return (
                  <li key={String(item.id ?? i)}>
                    <div className="account-item-product">
                      {imageSrc ? (
                        <OrderItemThumb src={imageSrc} href={href} />
                      ) : null}
                      {href ? (
                        <Link href={href} className="account-item-name">
                          {name}
                          {item.quantity != null ? ` × ${item.quantity}` : ""}
                        </Link>
                      ) : (
                        <span className="account-item-name">
                          {name}
                          {item.quantity != null ? ` × ${item.quantity}` : ""}
                        </span>
                      )}
                    </div>
                    <div className="account-item-actions">
                      <span className="account-item-id">
                        {item.id != null
                          ? ar
                            ? `منتج #${item.id}`
                            : `Item #${item.id}`
                          : ""}
                      </span>
                      {writeReviewHref ? (
                        <Link href={writeReviewHref} className="account-item-review">
                          {ar ? "اكتب تقييماً" : "Write a review"}
                        </Link>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="account-muted">
              {ar ? "لا توجد منتجات في هذا الطلب." : "No items on this order."}
            </p>
          )}
          <p className="account-note">
            {delivered
              ? ar
                ? "بعد التسليم يمكنك تقييم كل منتج من هذا الطلب."
                : "This order is delivered. You can review each purchased item."
              : ar
                ? "يمكنك كتابة تقييم بعد تسليم الطلب."
                : "Reviews open after this order is delivered."}
          </p>
        </section>

        <aside className="account-panel account-summary">
          <h2>{ar ? "الملخص" : "Summary"}</h2>
          <div className="account-summary-row">
            <span>{ar ? "المجموع" : "Subtotal"}</span>
            <span>{formatMoney(Number(order.subtotal ?? 0), currency)}</span>
          </div>
          <div className="account-summary-row">
            <span>{ar ? "الشحن" : "Shipping"}</span>
            <span>{formatMoney(Number(order.shipping_total ?? 0), currency)}</span>
          </div>
          <div className="account-summary-row">
            <span>{ar ? "الضريبة" : "Tax"}</span>
            <span>{formatMoney(Number(order.tax_total ?? 0), currency)}</span>
          </div>
          <div className="account-summary-row is-total">
            <span>{ar ? "الإجمالي" : "Total"}</span>
            <span>{formatMoney(Number(order.grand_total ?? 0), currency)}</span>
          </div>
          <Link
            href={accountHref("orders")}
            className="kham-cta cart-continue account-back"
          >
            {ar ? "العودة إلى الطلبات" : "Back to orders"}
          </Link>
        </aside>
      </div>

      {order.shipments && order.shipments.length > 0 ? (
        <section className="account-panel account-shipments">
          <h2>{ar ? "الشحنات" : "Shipments"}</h2>
          <ul>
            {order.shipments.map((shipment, i) => (
              <li key={i}>
                {[shipment.carrier, shipment.tracking_number, shipment.status]
                  .filter(Boolean)
                  .join(" · ") || (ar ? "شحنة" : "Shipment")}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
