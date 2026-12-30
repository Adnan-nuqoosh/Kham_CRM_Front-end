"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  ApiClientError,
  friendlyApiError,
  storeApi,
  type StorefrontOrderDetail,
  type StorefrontOrderSummary,
} from "@/lib/api";
import { accountHref } from "@/lib/account-href";
import {
  clearPendingPayment,
  httpsPaymentUrl,
  isPendingPaymentStatus,
  orderNumberFromSearchParams,
  readPendingPaymentOrder,
  rememberPendingPayment,
  sanitizeOrderNumber,
} from "@/lib/pending-payment";
import { formatMoney } from "@/lib/money";
import { useHydrated, useShop } from "@/lib/store";
import { InlineMicroSpinner, SectionLoader } from "@/components/section-loaders";
import { Button } from "@/components/ui/button";

function statusLabel(status?: string | null) {
  if (!status) return "unknown";
  return status.replaceAll("_", " ");
}

function recoveryStatus(order: StorefrontOrderDetail | null) {
  return (
    order?.payment_recovery?.payment_status ?? order?.payment_status ?? null
  );
}

function isPaidStatus(status?: string | null) {
  return String(status ?? "").toLowerCase() === "paid";
}

function paymentStatusValue(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "value" in value) {
    const nested = (value as { value?: unknown }).value;
    return typeof nested === "string" ? nested : null;
  }
  return null;
}

function pickAccountOrder(orders: StorefrontOrderSummary[]): string | null {
  const pending = orders.find((order) => {
    const status = String(
      paymentStatusValue(order.payment_status) ?? "",
    ).toLowerCase();
    return status === "pending" || status === "authorized";
  });
  return sanitizeOrderNumber(pending?.order_number ?? orders[0]?.order_number);
}

function isTerminalHttpError(err: unknown) {
  return (
    err instanceof ApiClientError &&
    (err.status === 401 || err.status === 403 || err.status === 404)
  );
}

function shouldKeepPolling(order: StorefrontOrderDetail) {
  const recovery = order.payment_recovery;
  const status = recoveryStatus(order);
  if (isPaidStatus(status)) return false;
  if (!isPendingPaymentStatus(status)) return false;
  if (recovery?.can_resume_payment) return false;
  if (recovery?.requires_reconciliation) return false;
  return true;
}

export default function PaymentResultPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-6 py-20 text-center">
          <SectionLoader label="Confirming payment" />
        </div>
      }
    >
      <PaymentResultContent />
    </Suspense>
  );
}

function PaymentResultContent() {
  const hydrated = useHydrated();
  const searchParams = useSearchParams();
  const token = useShop((s) => s.token);
  const accountsEnabled = useShop((s) => s.customerAccountsEnabled);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [order, setOrder] = useState<StorefrontOrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resolving, setResolving] = useState(true);
  const [loading, setLoading] = useState(true);
  const [polls, setPolls] = useState(0);
  const [resumeBusy, setResumeBusy] = useState(false);

  const queryKey = searchParams.toString();

  useEffect(() => {
    if (!hydrated) return;

    if (!token) {
      setResolving(false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 8;
    let timer: number | undefined;

    async function resolveOrderNumber() {
      const fromUrl = orderNumberFromSearchParams(searchParams);
      if (fromUrl) return fromUrl;

      const fromSession = readPendingPaymentOrder();
      if (fromSession) return fromSession;

      const res = await storeApi.orders({ per_page: 15 });
      return pickAccountOrder(res.data ?? []);
    }

    async function tick(resolved: string) {
      attempts += 1;
      setPolls(attempts);
      setLoading(true);
      try {
        const res = await storeApi.order(resolved);
        if (cancelled) return;
        const detail = res.data;
        setOrder(detail);
        setError(null);
        const status = recoveryStatus(detail);
        if (isPaidStatus(status)) {
          clearPendingPayment();
          setLoading(false);
          return;
        }
        if (!shouldKeepPolling(detail)) {
          setLoading(false);
          return;
        }
      } catch (err) {
        if (cancelled) return;
        setError(friendlyApiError(err, "Could not refresh payment status."));
        if (isTerminalHttpError(err)) {
          setLoading(false);
          return;
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      if (!cancelled && attempts < maxAttempts) {
        timer = window.setTimeout(() => {
          void tick(resolved);
        }, 2500);
      }
    }

    setResolving(true);
    setLoading(true);
    setError(null);
    setOrder(null);
    setPolls(0);

    void (async () => {
      try {
        const resolved = await resolveOrderNumber();
        if (cancelled) return;
        setOrderNumber(resolved);
        setResolving(false);
        if (!resolved) {
          setLoading(false);
          return;
        }
        rememberPendingPayment(resolved);
        await tick(resolved);
      } catch (err) {
        if (cancelled) return;
        setOrderNumber(null);
        setError(friendlyApiError(err, "Could not find the payment order."));
        setResolving(false);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [hydrated, token, queryKey, searchParams]);

  const status = recoveryStatus(order);
  const paid = isPaidStatus(status);
  const recovery = order?.payment_recovery;
  const resumeUrl = useMemo(() => {
    if (paid) return null;
    if (!recovery?.can_resume_payment) return null;
    return httpsPaymentUrl(recovery.payment_url);
  }, [paid, recovery]);
  const needsReconciliation = Boolean(
    !paid && !resumeUrl && recovery?.requires_reconciliation,
  );

  if (!hydrated || resolving) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Payment result
        </p>
        <h1 className="mt-3 font-display text-5xl">Confirming payment</h1>
        <div className="mt-8 flex justify-center">
          <SectionLoader label="Finding your order" />
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Payment result
        </p>
        <h1 className="mt-3 font-display text-5xl">Sign in to confirm</h1>
        <p className="mt-4 text-sm text-muted">
          After MyFatoorah redirects back, sign in to confirm this order with
          your account. Returning from the payment page is not proof that it
          was paid.
        </p>
        {accountsEnabled ? (
          <Button
            className="mt-8"
            onClick={() => window.dispatchEvent(new Event("kham:open-signin"))}
          >
            Sign in
          </Button>
        ) : null}
      </div>
    );
  }

  if (!orderNumber) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Payment result
        </p>
        <h1 className="mt-3 font-display text-5xl">No pending payment</h1>
        <p className="mt-4 text-sm text-muted">
          {error ||
            "Start checkout again, or open your orders to review recent payments."}
        </p>
        <div className="mt-8 flex justify-center gap-4">
          {accountsEnabled ? (
            <Link href={accountHref("orders")}>
              <Button variant="outline">View orders</Button>
            </Link>
          ) : null}
          <Link href="/checkout">
            <Button>Checkout</Button>
          </Link>
        </div>
      </div>
    );
  }

  const heading = paid
    ? "Payment received"
    : needsReconciliation
      ? "Payment needs review"
      : resumeUrl
        ? "Payment incomplete"
        : loading
          ? "Confirming payment"
          : isPendingPaymentStatus(status)
            ? "Payment pending"
            : "Payment not completed";

  return (
    <div className="mx-auto max-w-lg px-6 py-20 text-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
        Payment result
      </p>
      <h1 className="mt-3 font-display text-5xl">{heading}</h1>
      {loading && !paid ? (
        <div className="mt-6 flex justify-center">
          <InlineMicroSpinner label="Confirming payment" />
        </div>
      ) : null}
      <p className="mt-4 text-sm text-muted">
        Order <span className="tabular-nums text-ink">{orderNumber}</span>
        {status ? ` · ${statusLabel(status)}` : null}
      </p>
      {order?.grand_total != null ? (
        <p className="mt-2 text-sm tabular-nums text-muted">
          {formatMoney(
            Number(order.grand_total),
            order.currency_code || "EGP",
          )}
        </p>
      ) : null}
      {error ? (
        <p className="mt-6 rounded-xl bg-sand/70 px-4 py-3 text-sm text-ink">
          {error}
        </p>
      ) : null}
      {needsReconciliation ? (
        <p className="mt-6 text-sm text-muted">
          Payment initiation needs reconciliation. Contact support before
          starting another payment for this order.
        </p>
      ) : null}
      {resumeUrl ? (
        <p className="mt-6 text-sm text-muted">
          Payment is still pending. Continue only if you want to finish this
          existing payment.
        </p>
      ) : null}
      {!paid && !error && !needsReconciliation && !resumeUrl ? (
        <p className="mt-6 text-xs text-muted">
          Status is confirmed from your order after MyFatoorah’s webhook
          settles it
          {polls > 1 ? ` (checked ${polls}×)` : ""}. This return page is not
          proof of payment.
        </p>
      ) : null}
      {paid ? (
        <p className="mt-6 text-sm text-muted">
          Payment was confirmed on your order.
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        {resumeUrl ? (
          <Button
            disabled={resumeBusy}
            onClick={() => {
              setResumeBusy(true);
              rememberPendingPayment(orderNumber, resumeUrl);
              window.location.assign(resumeUrl);
            }}
          >
            Continue payment
          </Button>
        ) : null}
        {accountsEnabled ? (
          <Link href={accountHref("orders", orderNumber)}>
            <Button variant="outline">View order</Button>
          </Link>
        ) : null}
        <Link href="/">
          <Button variant={resumeUrl ? "outline" : undefined}>
            Back to the house
          </Button>
        </Link>
      </div>
    </div>
  );
}
