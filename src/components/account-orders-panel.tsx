"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  friendlyApiError,
  hasLaterPage,
  paginationFromMeta,
  storeApi,
  type StorefrontOrderSummary,
} from "@/lib/api";
import { accountHref } from "@/lib/account-href";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";
import { useShop } from "@/lib/store";
import { SectionLoader } from "@/components/section-loaders";

const ORDERS_PER_PAGE = 15;

export function AccountOrdersPanel({ ar }: { ar: boolean }) {
  const token = useShop((s) => s.token);
  const [orders, setOrders] = useState<StorefrontOrderSummary[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void storeApi
      .orders({ page: 1, per_page: ORDERS_PER_PAGE })
      .then((res) => {
        if (cancelled) return;
        const pagination = paginationFromMeta(res.meta);
        setOrders(res.data ?? []);
        setPage(pagination.currentPage);
        setLastPage(pagination.lastPage);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(friendlyApiError(err, "Could not load orders."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function loadMore() {
    if (loadingMore || page >= lastPage) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await storeApi.orders({
        page: nextPage,
        per_page: ORDERS_PER_PAGE,
      });
      const pagination = paginationFromMeta(res.meta);
      setOrders((prev) => {
        const seen = new Set(prev.map((order) => order.order_number));
        const extra = (res.data ?? []).filter(
          (order) => !seen.has(order.order_number),
        );
        return [...prev, ...extra];
      });
      setPage(pagination.currentPage || nextPage);
      setLastPage(pagination.lastPage);
      setError(null);
    } catch (err) {
      setError(friendlyApiError(err, "Could not load more orders."));
    } finally {
      setLoadingMore(false);
    }
  }

  if (!token) {
    return (
      <section className="account-panel">
        <h2>{ar ? "طلباتي" : "My orders"}</h2>
        <p className="account-muted">
          {ar ? "سجّل الدخول لعرض طلباتك." : "Sign in to view your orders."}
        </p>
      </section>
    );
  }

  if (loading) {
    return <SectionLoader label={ar ? "جارٍ تحميل الطلبات" : "Loading orders"} />;
  }

  if (error && orders.length === 0) {
    return <p className="account-alert">{error}</p>;
  }

  if (orders.length === 0) {
    return (
      <section className="account-panel">
        <h2>{ar ? "طلباتي" : "My orders"}</h2>
        <p className="account-muted">
          {ar ? "لا توجد طلبات بعد." : "No orders yet."}
        </p>
        <div className="account-form-actions">
          <Link href="/shop" className="kham-cta account-save">
            {ar ? "تسوق المجموعة" : "Shop the collection"}
          </Link>
        </div>
      </section>
    );
  }

  const canLoadMore = hasLaterPage({
    currentPage: page,
    lastPage,
    perPage: ORDERS_PER_PAGE,
    total: 0,
  });

  return (
    <section className="account-panel">
      <h2>{ar ? "طلباتي" : "My orders"}</h2>
      {error ? <p className="account-alert">{error}</p> : null}
      <ul className="account-orders">
        {orders.map((order) => {
          const number = order.order_number || String(order.id);
          const total = Number(order.grand_total ?? 0);
          const placed = order.placed_at || order.created_at;
          const href = accountHref("orders", number);
          return (
            <li key={number} className="account-order">
              <div className="min-w-0">
                <Link href={href} className="account-order-number">
                  {number}
                </Link>
                <p className="account-order-meta">
                  {[
                    orderStatusLabel(order.status, ar),
                    orderStatusLabel(order.payment_status, ar),
                    placed
                      ? new Date(placed).toLocaleDateString(ar ? "ar-EG" : "en-GB")
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="account-order-side">
                <span className="account-order-total">
                  {Number.isFinite(total)
                    ? formatMoney(total, order.currency_code || "EGP")
                    : "—"}
                </span>
                <Link href={href} className="kham-cta account-order-view">
                  {ar ? "عرض الطلب" : "View order"}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      {canLoadMore ? (
        <div className="account-form-actions account-pager">
          <button
            type="button"
            className="kham-cta account-save"
            disabled={loadingMore}
            onClick={() => void loadMore()}
          >
            {loadingMore
              ? ar
                ? "جارٍ التحميل…"
                : "Loading…"
              : ar
                ? "المزيد من الطلبات"
                : "Load more orders"}
          </button>
        </div>
      ) : null}
    </section>
  );
}
