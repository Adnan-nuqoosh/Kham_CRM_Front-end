"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ApiClientError,
  friendlyApiError,
  storeApi,
  type StorefrontAddress,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";
import {
  defaultCityForMarket,
  getStoreMarketByCode,
  resolveMarketId,
} from "@/lib/markets";
import { citiesForCountry } from "@/lib/shipping-regions";
import { checkoutBlockerMessages } from "@/lib/checkout-readiness";
import { useCatalog } from "@/lib/catalog-data";
import { cartTotal, useHydrated, useShop } from "@/lib/store";
import {
  hasErrors,
  inputClass,
  sanitizeEmail,
  sanitizePersonName,
  sanitizePhone,
  validateCheckout,
  type FieldErrors,
} from "@/lib/validation";
import { FieldError } from "@/components/field-error";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { ButtonBusy, processingLabel } from "@/components/section-loaders";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { rememberPendingPayment } from "@/lib/pending-payment";

const fieldInput =
  "mt-2 h-11 w-full rounded-full border border-[#d7c1aa] bg-transparent px-4 text-sm text-ink outline-none transition-colors focus:border-[#44583d]";

const envTestCheckout =
  process.env.NEXT_PUBLIC_STOREFRONT_TEST_CHECKOUT === "true";

const IDEMPOTENCY_STORAGE_KEY = "kham:checkout_idempotency";

function parseMoney(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function checkoutFingerprint(payload: {
  marketId: number;
  paymentMethod: string;
  email?: string;
  items: Array<{ variant_id: number; quantity: number }>;
  shipping: {
    first_name: string;
    last_name: string | null;
    phone: string;
    line1: string;
    city: string;
    country_code: string;
  };
  coupon?: string | null;
}) {
  return JSON.stringify(payload);
}

function normalizeCouponCode(value: string) {
  return value.trim().toUpperCase().slice(0, 80);
}

function couponErrorMessage(err: unknown, ar: boolean) {
  if (err instanceof ApiClientError) {
    const field = err.errors?.coupon_code;
    if (Array.isArray(field) && field[0]) return String(field[0]);
  }
  return friendlyApiError(
    err,
    ar
      ? "تعذر تطبيق رمز الخصم. يمكنك المتابعة بدونه."
      : "We couldn’t apply that promo code. You can continue without it.",
  );
}

function createIdempotencyKey() {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  return `web-${id}`;
}

let memoryIdempotency: { key: string; fingerprint: string } | null = null;

function readStoredIdempotency() {
  try {
    const raw = sessionStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as { key?: string; fingerprint?: string };
      if (
        typeof stored.fingerprint === "string" &&
        typeof stored.key === "string" &&
        stored.key.length >= 16
      ) {
        return { key: stored.key, fingerprint: stored.fingerprint };
      }
    }
  } catch {
    /* fall back to in-memory attempt */
  }
  return memoryIdempotency;
}

function persistIdempotency(attempt: { key: string; fingerprint: string }) {
  memoryIdempotency = attempt;
  try {
    sessionStorage.setItem(IDEMPOTENCY_STORAGE_KEY, JSON.stringify(attempt));
  } catch {
    /* private mode still reuses the in-memory key */
  }
}

function getOrCreateIdempotencyKey(fingerprint: string) {
  const stored = readStoredIdempotency();
  if (stored?.fingerprint === fingerprint) return stored.key;
  const attempt = { key: createIdempotencyKey(), fingerprint };
  persistIdempotency(attempt);
  return attempt.key;
}

function clearIdempotencyKey() {
  memoryIdempotency = null;
  try {
    sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

const destinationRequests = new Map<
  number,
  ReturnType<typeof storeApi.destinations>
>();

function addressLabel(address: StorefrontAddress) {
  const name = [address.first_name, address.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  const line = [address.line1, address.line2].filter(Boolean).join(", ");
  return [name, line, address.city].filter(Boolean).join(" · ");
}

function matchCityOption(city: string, options: string[]) {
  const needle = city.trim().toLowerCase();
  return options.find((option) => option.trim().toLowerCase() === needle);
}

function loadDestinations(marketId: number) {
  const cached = destinationRequests.get(marketId);
  if (cached) return cached;
  const request = storeApi.destinations(marketId).catch((err) => {
    destinationRequests.delete(marketId);
    throw err;
  });
  destinationRequests.set(marketId, request);
  return request;
}

export default function CheckoutPage() {
  const cart = useShop((s) => s.cart);
  const user = useShop((s) => s.user);
  const token = useShop((s) => s.token);
  const clearCart = useShop((s) => s.clearCart);
  const bootstrapMarkets = useShop((s) => s.bootstrapMarkets);
  const marketCode = useShop((s) => s.marketCode);
  const checkoutReady = useShop((s) => s.checkoutReady);
  const sandboxCheckoutReady = useShop((s) => s.sandboxCheckoutReady);
  const checkoutBlockers = useShop((s) => s.checkoutBlockers);
  const sandboxCheckoutBlockers = useShop((s) => s.sandboxCheckoutBlockers);
  const checkoutTaxStatus = useShop((s) => s.checkoutTaxStatus);
  const sandboxTaxStatus = useShop((s) => s.sandboxTaxStatus);
  const localMockCheckout = useShop((s) => s.localMockCheckout);
  const accountsEnabled = useShop((s) => s.customerAccountsEnabled);
  const couponsEnabled = useShop((s) => s.couponsEnabled);
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { currencyCode } = useCatalog();
  const quoteMarketId = resolveMarketId(marketCode);

  // Prefer paid sandbox/production over local mock whenever sandbox is ready.
  const testCheckoutEnabled =
    (envTestCheckout || localMockCheckout) && !sandboxCheckoutReady;
  const canProductionCheckout = Boolean(token && checkoutReady);
  const canSandboxCheckout = Boolean(token && sandboxCheckoutReady);
  const canPaidCheckout = canProductionCheckout || canSandboxCheckout;
  const sandboxIntended =
    sandboxCheckoutReady ||
    (sandboxCheckoutBlockers.length > 0 &&
      !sandboxCheckoutBlockers.includes("SANDBOX_CHECKOUT_DISABLED"));
  const settingsBlockerCodes =
    checkoutReady || sandboxCheckoutReady
      ? []
      : sandboxIntended
        ? sandboxCheckoutBlockers
        : checkoutBlockers;

  const [cityOptions, setCityOptions] = useState<string[]>(() => [
    ...citiesForCountry(marketCode),
  ]);
  const [otherCitiesSupported, setOtherCitiesSupported] = useState(false);
  const [city, setCity] = useState<string>(
    () => defaultCityForMarket(marketCode),
  );
  const [customCity, setCustomCity] = useState("");
  const [name, setName] = useState(user?.name ?? "");
  const [address, setAddress] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<StorefrontAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | "new">(
    "new",
  );
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [paymentMethod, setPaymentMethod] = useState<
    "CARD" | "APPLE_PAY" | "GOOGLE_PAY" | "KNET"
  >("CARD");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [placed, setPlaced] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  /** True while handing off to MyFatoorah — avoid flashing the thank-you page. */
  const [redirectingPayment, setRedirectingPayment] = useState(false);
  const [quotedSubtotal, setQuotedSubtotal] = useState<number | null>(null);
  const [quotedDiscount, setQuotedDiscount] = useState<number | null>(null);
  const [quotedShipping, setQuotedShipping] = useState<number | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [quotedTax, setQuotedTax] = useState<number | null>(null);
  const [quotedTaxStatus, setQuotedTaxStatus] = useState<string | null>(null);
  const [quotedTotalBeforeTax, setQuotedTotalBeforeTax] = useState<number | null>(
    null,
  );
  const [quotedEstimatedTotal, setQuotedEstimatedTotal] = useState<number | null>(
    null,
  );
  const [quotedFinalPayable, setQuotedFinalPayable] = useState<number | null>(
    null,
  );
  const [quotedTaxMethod, setQuotedTaxMethod] = useState<string | null>(null);
  const [quotedCurrency, setQuotedCurrency] = useState<string | null>(null);
  const [quoteNote, setQuoteNote] = useState<string | null>(null);
  const [quoteBlockers, setQuoteBlockers] = useState<string[]>([]);
  const [quoteOk, setQuoteOk] = useState(false);

  function clearQuoteBreakdown() {
    setQuotedSubtotal(null);
    setQuotedDiscount(null);
    setQuotedShipping(null);
    setQuotedTax(null);
    setQuotedTaxStatus(null);
    setQuotedTotalBeforeTax(null);
    setQuotedEstimatedTotal(null);
    setQuotedFinalPayable(null);
    setQuotedTaxMethod(null);
    setQuotedCurrency(null);
    setQuoteOk(false);
    setQuoteNote(null);
    setQuoteBlockers([]);
  }

  async function loadDestinationsForMarket(id: number, code: string) {
    const market = getStoreMarketByCode(code);
    const country = (market.countryCode || code).toUpperCase();
    try {
      const res = await loadDestinations(id);
      const cities = res.data.cities?.length
        ? res.data.cities
        : [...citiesForCountry(country)];
      return {
        cities,
        otherCitiesSupported: Boolean(res.data.other_cities_supported),
      };
    } catch {
      return {
        cities: [...citiesForCountry(country)],
        otherCitiesSupported: false,
      };
    }
  }

  useEffect(() => {
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
    setPhone(user?.phone ?? "");
  }, [user]);

  // Refresh checkout gates (sandbox/production/mock) when opening checkout.
  useEffect(() => {
    void bootstrapMarkets();
  }, [bootstrapMarkets]);

  useEffect(() => {
    if (couponsEnabled) return;
    setAppliedCoupon(null);
    setCouponError(null);
  }, [couponsEnabled]);

  useEffect(() => {
    if (!token) {
      setSavedAddresses([]);
      setSelectedAddressId("new");
      return;
    }
    let cancelled = false;
    void storeApi
      .addresses()
      .then((res) => {
        if (cancelled) return;
        const country = (
          getStoreMarketByCode(marketCode).countryCode || marketCode
        ).toUpperCase();
        const rows = (res.data ?? []).filter(
          (row) =>
            row.type !== "billing" &&
            String(row.country_code || "").toUpperCase() === country,
        );
        setSavedAddresses(rows);
      })
      .catch(() => {
        if (!cancelled) setSavedAddresses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [token, marketCode]);

  // Sync shipping country when the header market changes — do not clear cart here.
  useEffect(() => {
    clearQuoteBreakdown();
    setAppliedCoupon(null);
    setCouponError(null);
    setError(null);
    let cancelled = false;
    void loadDestinationsForMarket(quoteMarketId, marketCode).then((dest) => {
      if (cancelled) return;
      setCityOptions(
        dest.cities.length
          ? dest.cities
          : [
              ...citiesForCountry(
                getStoreMarketByCode(marketCode).countryCode || marketCode,
              ),
            ],
      );
      setOtherCitiesSupported(dest.otherCitiesSupported);
      setCity(
        dest.cities[0] ??
          (dest.otherCitiesSupported ? "" : defaultCityForMarket(marketCode)),
      );
      setCustomCity("");
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when shop market changes
  }, [marketCode, quoteMarketId]);

  const localTotal = cartTotal(cart);
  const items = useMemo(
    () =>
      cart.map((l) => ({
        variant_id: l.variantId,
        quantity: l.qty,
      })),
    [cart],
  );

  const marketCountry = (
    getStoreMarketByCode(marketCode).countryCode || marketCode
  ).toUpperCase();
  const marketCountryName = getStoreMarketByCode(marketCode).name;
  const resolvedCity = otherCitiesSupported && customCity.trim()
    ? customCity.trim()
    : city;

  function applySavedAddress(saved: StorefrontAddress) {
    const fullName = [saved.first_name, saved.last_name]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (fullName) setName(sanitizePersonName(fullName));
    if (saved.phone) setPhone(sanitizePhone(saved.phone));
    setAddress(
      [saved.line1, saved.line2].filter(Boolean).join(", ").trim(),
    );
    const matched = matchCityOption(saved.city, cityOptions);
    if (matched) {
      setCity(matched);
      setCustomCity("");
    } else if (otherCitiesSupported) {
      setCustomCity(saved.city);
    } else if (saved.city) {
      setCity(saved.city);
    }
    setSelectedAddressId(saved.id);
    clearQuoteBreakdown();
    setError(null);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.name;
      delete next.phone;
      delete next.address;
      delete next.city;
      return next;
    });
  }

  useEffect(() => {
    if (!token || savedAddresses.length === 0) return;
    if (selectedAddressId !== "new") return;
    if (address.trim()) return;
    const preferred =
      savedAddresses.find((row) => row.is_default) ?? savedAddresses[0];
    if (preferred) applySavedAddress(preferred);
    // Apply the default saved address once the list and city options are ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, savedAddresses, cityOptions, otherCitiesSupported]);

  useEffect(() => {
    if (typeof selectedAddressId !== "number") return;
    const saved = savedAddresses.find((row) => row.id === selectedAddressId);
    if (!saved?.city) return;
    const matched = matchCityOption(saved.city, cityOptions);
    if (matched) {
      setCity(matched);
      setCustomCity("");
      return;
    }
    if (otherCitiesSupported) setCustomCity(saved.city);
  }, [cityOptions, otherCitiesSupported, savedAddresses, selectedAddressId]);

  function onCityChange(next: string) {
    setCity(next);
    setCustomCity("");
    clearQuoteBreakdown();
    setError(null);
  }

  function activeCoupon(override?: string | null) {
    if (!useShop.getState().couponsEnabled) return null;
    if (override === undefined) return appliedCoupon;
    return override;
  }

  async function refreshQuote(options?: {
    coupon?: string | null;
    couponAttempt?: boolean;
  }) {
    if (!items.length) return null;
    const coupon = activeCoupon(options?.coupon);
    try {
      const res = await storeApi.quote({
        market_id: quoteMarketId,
        items,
        shipping_address: {
          country_code: marketCountry,
          city: resolvedCity,
        },
        ...(coupon ? { coupon_code: coupon } : {}),
      });
      const q = res.data;
      const subtotal = parseMoney(q.subtotal ?? q.net_subtotal);
      const discount = parseMoney(q.discount_total) ?? 0;
      const netSubtotal = parseMoney(q.net_subtotal ?? q.subtotal);
      const shipping = parseMoney(q.shipping?.shipping_total) ?? 0;
      const beforeTax =
        parseMoney(q.total_before_tax) ??
        (netSubtotal !== null ? netSubtotal + shipping : null);
      const tax = parseMoney(q.tax_total);
      const estimated = parseMoney(q.estimated_total);
      const finalPayable = parseMoney(q.final_payable_total);

      setQuotedSubtotal(subtotal);
      setQuotedDiscount(discount > 0 ? discount : 0);
      if (coupon) {
        setAppliedCoupon(coupon);
        setCouponInput(coupon);
        setCouponError(null);
      }
      setQuotedShipping(shipping);
      setQuotedTax(tax);
      setQuotedTaxStatus(q.tax_status ?? null);
      setQuotedTaxMethod(q.tax_calculation_method ?? null);
      setQuotedTotalBeforeTax(beforeTax);
      setQuotedEstimatedTotal(estimated);
      setQuotedFinalPayable(
        q.is_final_payable_total || q.checkout_ready ? finalPayable : null,
      );
      setQuotedCurrency(q.currency_code || null);
      setQuoteOk(true);
      const quoteCodes = Array.isArray(q.checkout_blockers)
        ? q.checkout_blockers.map(String)
        : [];
      setQuoteBlockers(quoteCodes);
      // Quote API uses production readiness. Sandbox-ready markets can still pay
      // via /storefront/checkout/sandbox, so don't show the live-only warning then.
      const payableNow =
        Boolean(q.is_final_payable_total) ||
        Boolean(q.checkout_ready) ||
        checkoutReady ||
        sandboxCheckoutReady;
      setQuoteNote(
        payableNow
          ? null
          : ar
            ? "هذا سعر تقديري. الإجمالي النهائي يظهر بعد جاهزية الضريبة والشحن والدفع."
            : "This is a provisional quote. The final payable total appears after tax, shipping, and payment are ready.",
      );
      setError(null);
      return q;
    } catch (err) {
      if (options?.couponAttempt) {
        setCouponError(couponErrorMessage(err, Boolean(ar)));
        return null;
      }
      clearQuoteBreakdown();
      setError(
        friendlyApiError(
          err,
          "We couldn’t update your order total. Please try again.",
        ),
      );
      return null;
    }
  }

  async function applyCoupon() {
    const code = normalizeCouponCode(couponInput);
    if (!code) {
      setCouponError(ar ? "أدخلي رمز الخصم." : "Enter a promo code.");
      return;
    }
    setCouponBusy(true);
    setCouponError(null);
    try {
      await refreshQuote({ coupon: code, couponAttempt: true });
    } finally {
      setCouponBusy(false);
    }
  }

  async function removeCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
    await refreshQuote({ coupon: null });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPaymentUrl(null);
    const nextErrors = validateCheckout({
      name,
      phone,
      email,
      requireEmail: !token,
      address,
      countryCode: marketCountry,
      city: resolvedCity,
    });
    setFieldErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setError("Please fix the highlighted fields.");
      return;
    }
    setBusy(true);
    let handingOffToPayment = false;
    try {
      // Fresh gates — avoid stale mock path after sandbox was enabled.
      await bootstrapMarkets({ force: true });
      const {
        token: latestToken,
        checkoutReady: prodReady,
        sandboxCheckoutReady: sandboxReady,
        localMockCheckout: mockReady,
      } = useShop.getState();
      const useProduction = Boolean(latestToken && prodReady);
      const useSandbox = Boolean(latestToken && sandboxReady);
      const useMock =
        !useProduction &&
        !useSandbox &&
        !sandboxReady &&
        (envTestCheckout || mockReady);

      const coupon =
        useProduction || useSandbox ? activeCoupon() : null;
      const quote = await refreshQuote({ coupon });
      if (!quote) return;

      const [first, ...rest] = name.trim().split(/\s+/);
      const shipping_address = {
        first_name: first || name,
        last_name: rest.join(" ") || null,
        phone,
        line1: address,
        city: resolvedCity,
        country_code: marketCountry,
      };
      const idempotency_key = getOrCreateIdempotencyKey(
        checkoutFingerprint({
          marketId: quoteMarketId,
          paymentMethod: useProduction || useSandbox ? paymentMethod : "mock_fatoora",
          email: useProduction || useSandbox ? undefined : email || "guest@example.com",
          items,
          shipping: shipping_address,
          ...(coupon ? { coupon } : {}),
        }),
      );

      if (sandboxReady && !latestToken) {
        setError("Sign in to pay with MyFatoorah sandbox.");
        window.dispatchEvent(new Event("kham:open-signin"));
        return;
      }

      if (useProduction || useSandbox) {
        const res = useProduction
          ? await storeApi.checkout({
              idempotency_key,
              market_id: quoteMarketId,
              payment_method: paymentMethod,
              items,
              shipping_address,
              ...(coupon ? { coupon_code: coupon } : {}),
            })
          : await storeApi.sandboxCheckout({
              idempotency_key,
              market_id: quoteMarketId,
              payment_method: paymentMethod,
              items,
              shipping_address,
              ...(coupon ? { coupon_code: coupon } : {}),
            });
        const data = res.data;
        const orderNumber = data.order_number || "OK";
        if (data.payment_url) {
          // Do not set `placed` here — that mounts the thank-you UI before
          // navigation and feels like payment was already completed.
          handingOffToPayment = true;
          rememberPendingPayment(orderNumber, data.payment_url);
          setPaymentUrl(data.payment_url);
          setRedirectingPayment(true);
          clearIdempotencyKey();
          clearCart();
          window.location.assign(data.payment_url);
          return;
        }
        if (data.payment_status === "paid") {
          setPlaced(orderNumber);
          clearIdempotencyKey();
          clearCart();
          return;
        }
        setError(
          "Order was created but no payment URL was returned. Open the order and use Complete payment if available.",
        );
        return;
      }

      if (!useMock) {
        if (!latestToken && (prodReady || sandboxReady)) {
          setError(
            sandboxReady
              ? "Sign in to pay with MyFatoorah sandbox."
              : "Sign in to complete checkout.",
          );
          window.dispatchEvent(new Event("kham:open-signin"));
          return;
        }
        setError(
          blockerNotes.length > 0
            ? null
            : "Paid checkout isn’t ready for this market yet.",
        );
        return;
      }

      const res = await storeApi.testCheckout({
        idempotency_key,
        market_id: quoteMarketId,
        items,
        customer: {
          first_name: first || name,
          last_name: rest.join(" ") || null,
          email: email || "guest@example.com",
          phone,
        },
        shipping_address,
      });
      const order = res.data as { order_number?: string; id?: number };
      setPlaced(order.order_number || String(order.id || "OK"));
      clearIdempotencyKey();
      clearCart();
    } catch (err) {
      setRedirectingPayment(false);
      setError(
        friendlyApiError(
          err,
          "We couldn’t place your order. Please try again.",
        ),
      );
    } finally {
      // Keep busy while the browser navigates to MyFatoorah.
      if (!handingOffToPayment) setBusy(false);
    }
  }

  const title = ar ? "إتمام الشراء" : "Checkout";
  const hero = (
    <ShopHeroBanner
      title={title}
      crumbs={[
        { href: "/", label: ar ? "الرئيسية" : "Home" },
        { href: "/cart", label: ar ? "السلة" : "Cart" },
        { label: title },
      ]}
      description={
        ar
          ? "أكملي بيانات التوصيل وراجعي حقيبتك قبل تأكيد الطلب."
          : "Add your delivery details and review the bag before placing the order."
      }
    />
  );

  if (redirectingPayment) {
    return (
      <div className="mx-auto max-w-[1600px] px-[15px] py-10">
        {hero}
        <div className="checkout-status">
          <p className="checkout-kicker">{ar ? "الدفع" : "Checkout"}</p>
          <h1>{ar ? "جارٍ التحويل إلى الدفع…" : "Redirecting to payment…"}</h1>
          <p>
            {ar
              ? "نفتح MyFatoorah بأمان. إذا لم يحدث شيء، استخدمي الزر أدناه."
              : "Opening MyFatoorah securely. If nothing happens, use the button below."}
          </p>
          {paymentUrl ? (
            <div className="checkout-status-actions">
              <a href={paymentUrl}>
                <Button>{ar ? "متابعة الدفع" : "Continue to payment"}</Button>
              </a>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (cart.length === 0 && !placed) {
    return (
      <div className="mx-auto max-w-[1600px] px-[15px] py-10">
        {hero}
        <div className="checkout-status">
          <h1>{ar ? "حقيبتك فارغة" : "Your bag is empty"}</h1>
          <div className="checkout-status-actions">
            <Link href="/shop">
              <Button>{ar ? "تسوق المجموعة" : "Shop the collection"}</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (placed) {
    return (
      <div className="mx-auto max-w-[1600px] px-[15px] py-10">
        {hero}
        <div className="checkout-status">
          <p className="checkout-kicker">
            {ar ? "تم استلام الطلب" : "Order received"}
          </p>
          <h1>{ar ? "شكراً لك." : "Thank you."}</h1>
          <p>
            {ar ? "المرجع" : "Reference"}{" "}
            <span className="tabular-nums text-ink">{placed}</span>.
          </p>
          {paymentUrl ? (
            <div className="checkout-status-actions">
              <a href={paymentUrl}>
                <Button>{ar ? "إكمال الدفع" : "Complete payment"}</Button>
              </a>
            </div>
          ) : null}
          {paymentUrl ? (
            <p>
              {ar
                ? "ستعودين إلى هنا بعد إعادة توجيه MyFatoorah إلى /payment-result."
                : "You’ll return here after MyFatoorah redirects to /payment-result."}
            </p>
          ) : null}
          <div className="checkout-status-actions">
            {accountsEnabled ? (
              <Link href="/account?tab=orders">
                <Button variant="outline">
                  {ar ? "عرض الطلبات" : "View orders"}
                </Button>
              </Link>
            ) : null}
            <Link href="/">
              <Button>{ar ? "العودة إلى الدار" : "Back to the house"}</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const displayCurrency = quotedCurrency || currencyCode;
  const blockerCodes =
    settingsBlockerCodes.length > 0
      ? settingsBlockerCodes
      : checkoutReady || sandboxCheckoutReady
        ? []
        : quoteBlockers;
  const blockerNotes = [
    ...new Set(checkoutBlockerMessages(blockerCodes, Boolean(ar))),
  ];
  const displayTaxStatus =
    quotedTaxStatus ??
    (sandboxIntended ? sandboxTaxStatus : checkoutTaxStatus);
  const hasQuote = quotedTotalBeforeTax !== null;
  const displayTotal =
    quotedFinalPayable ??
    quotedEstimatedTotal ??
    quotedTotalBeforeTax ??
    localTotal;
  const taxIncluded = quotedTaxMethod === "inclusive";
  const totalLabel = quotedFinalPayable !== null
    ? ar
      ? "المبلغ المستحق"
      : "Amount due"
    : quotedEstimatedTotal !== null
      ? ar
        ? "الإجمالي التقديري"
        : "Estimated total"
      : ar
        ? "الإجمالي قبل الضريبة"
        : "Total before tax";

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      {hero}
      <form onSubmit={onSubmit} noValidate className="checkout-form checkout-layout">
        <div className="checkout-panel">
          <p className="checkout-kicker">{ar ? "التوصيل" : "Delivery"}</p>
          <h2>{ar ? "بيانات الطلب" : "Order details"}</h2>
          <p>
            {ar
              ? "أدخلي الاسم والعنوان ومدينة التوصيل. يمكنك تحديث السعر بعد اختيار الوجهة."
              : "Enter your name, address, and delivery city. Update the quote after you choose the destination."}
          </p>
          <p className="checkout-note">
            {ar
              ? `الشحن متاح داخل ${marketCountryName} لهذا السوق. غيّري السوق من الأعلى للشحن إلى دولة أخرى.`
              : `Shipping is available in ${marketCountryName} for this market. Change the header market to ship to another country.`}
          </p>
          {!token && accountsEnabled ? (
            <p className="checkout-note">
              {ar
                ? "سجّلي الدخول لإتمام الشراء وسجل الطلبات. "
                : "Sign in for production checkout and order history. "}
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new Event("kham:open-signin"))
                }
              >
                {ar ? "فتح الحساب" : "Open account"}
              </button>
            </p>
          ) : null}

          <section className="checkout-section">
            <h3>{ar ? "التواصل" : "Contact"}</h3>
            <div className="checkout-fields">
              <label className="checkout-field">
                {ar ? "الاسم الكامل" : "Full name"}
                <input
                  value={name}
                  onChange={(e) => {
                    setName(sanitizePersonName(e.target.value));
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.name;
                      return next;
                    });
                  }}
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={inputClass(Boolean(fieldErrors.name), fieldInput)}
                />
                <FieldError message={fieldErrors.name} />
              </label>
              <label className="checkout-field">
                {ar ? "الهاتف" : "Phone"}
                <input
                  value={phone}
                  onChange={(e) => {
                    setPhone(sanitizePhone(e.target.value));
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.phone;
                      return next;
                    });
                  }}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+20 100 000 0000"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className={inputClass(Boolean(fieldErrors.phone), fieldInput)}
                />
                <FieldError message={fieldErrors.phone} />
              </label>
              {!token ? (
                <label className="checkout-field is-full">
                  {ar ? "البريد الإلكتروني" : "Email"}
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(sanitizeEmail(e.target.value));
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.email;
                        return next;
                      });
                    }}
                    autoComplete="email"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={inputClass(Boolean(fieldErrors.email), fieldInput)}
                  />
                  <FieldError message={fieldErrors.email} />
                </label>
              ) : null}
            </div>
          </section>

          <section className="checkout-section">
            <h3>{ar ? "العنوان" : "Shipping"}</h3>
            {token && savedAddresses.length > 0 ? (
              <div className="checkout-fields">
                <label className="checkout-field is-full">
                  {ar ? "عنوان محفوظ" : "Saved address"}
                  <Select
                    label={ar ? "عنوان محفوظ" : "Saved address"}
                    fullWidth
                    className="mt-2"
                    value={
                      selectedAddressId === "new"
                        ? "new"
                        : String(selectedAddressId)
                    }
                    onChange={(value) => {
                      if (value === "new") {
                        setSelectedAddressId("new");
                        return;
                      }
                      const saved = savedAddresses.find(
                        (row) => String(row.id) === value,
                      );
                      if (saved) applySavedAddress(saved);
                    }}
                    options={[
                      ...savedAddresses.map((row) => ({
                        value: String(row.id),
                        label: addressLabel(row),
                      })),
                      {
                        value: "new",
                        label: ar ? "عنوان جديد" : "Use a different address",
                      },
                    ]}
                  />
                </label>
              </div>
            ) : null}
            <div className="checkout-fields">
              <label className="checkout-field is-full">
                {ar ? "العنوان" : "Address"}
                <input
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.address;
                      return next;
                    });
                  }}
                  autoComplete="street-address"
                  aria-invalid={Boolean(fieldErrors.address)}
                  className={inputClass(Boolean(fieldErrors.address), fieldInput)}
                />
                <FieldError message={fieldErrors.address} />
              </label>
              <label className="checkout-field">
                {ar ? "الدولة" : "Country"}
                <input
                  value={marketCountryName}
                  readOnly
                  autoComplete="country-name"
                  aria-invalid={Boolean(fieldErrors.countryCode)}
                  className={inputClass(
                    Boolean(fieldErrors.countryCode),
                    fieldInput,
                  )}
                />
                <FieldError message={fieldErrors.countryCode} />
              </label>
              <label className="checkout-field">
                {ar ? "المدينة" : "City"}
                <Select
                  label="City"
                  fullWidth
                  className="mt-2"
                  value={city}
                  onChange={(v) => {
                    onCityChange(v);
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.city;
                      return next;
                    });
                  }}
                  options={cityOptions.map((c) => ({ value: c, label: c }))}
                />
                <FieldError message={fieldErrors.city} />
              </label>
              {otherCitiesSupported ? (
                <label className="checkout-field is-full">
                  {ar ? "مدينة أخرى (اختياري)" : "Other city (optional)"}
                  <input
                    value={customCity}
                    onChange={(e) => {
                      setCustomCity(e.target.value);
                      clearQuoteBreakdown();
                    }}
                    placeholder={
                      ar ? "إذا لم تكن مدينتك مدرجة" : "If your city isn’t listed"
                    }
                    className={fieldInput}
                  />
                </label>
              ) : null}
            </div>
          </section>

          {canPaidCheckout || sandboxCheckoutReady ? (
            <section className="checkout-section">
              <h3>{ar ? "الدفع" : "Payment"}</h3>
              <div className="checkout-fields">
                <label className="checkout-field is-full">
                  {ar ? "طريقة الدفع" : "Payment method"}
                  <Select
                    label="Payment"
                    fullWidth
                    className="mt-2"
                    value={paymentMethod}
                    onChange={(v) =>
                      setPaymentMethod(
                        v as "CARD" | "APPLE_PAY" | "GOOGLE_PAY" | "KNET",
                      )
                    }
                    options={[
                      { value: "CARD", label: "Card" },
                      { value: "APPLE_PAY", label: "Apple Pay" },
                      { value: "GOOGLE_PAY", label: "Google Pay" },
                      { value: "KNET", label: "KNET" },
                    ]}
                  />
                </label>
              </div>
            </section>
          ) : null}

          <div className="checkout-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => void refreshQuote()}
            >
              {ar ? "تحديث السعر" : "Update quote"}
            </Button>
            <Button
              type="submit"
              className={busy ? "is-processing" : undefined}
              disabled={
                busy ||
                ((canPaidCheckout ||
                  testCheckoutEnabled ||
                  sandboxCheckoutReady) &&
                  !quoteOk &&
                  items.length > 0)
              }
            >
              {busy ? (
                <ButtonBusy label={processingLabel(Boolean(ar))} />
              ) : canProductionCheckout ? (
                ar ? "ادفعي وأكملي الطلب" : "Pay & place order"
              ) : canSandboxCheckout ? (
                ar ? "الدفع التجريبي" : "Pay with sandbox"
              ) : sandboxCheckoutReady ? (
                ar ? "سجّلي الدخول للدفع" : "Sign in to pay"
              ) : testCheckoutEnabled ? (
                ar ? "تنفيذ طلب تجريبي" : "Place test order"
              ) : ar ? (
                "احصلي على السعر / تابعي"
              ) : (
                "Get quote / continue"
              )}
            </Button>
          </div>
          {quoteNote ? <p className="checkout-hint">{quoteNote}</p> : null}
          {blockerNotes.length > 0 && !canPaidCheckout ? (
            <ul className="checkout-hint space-y-1">
              {blockerNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
          {sandboxCheckoutReady && !token ? (
            <p className="checkout-hint">
              Sandbox payment is available — sign in, then place the order to pay
              on MyFatoorah.
            </p>
          ) : !canPaidCheckout &&
            !testCheckoutEnabled &&
            blockerNotes.length === 0 ? (
            <p className="checkout-hint">
              {ar
                ? "يُفتح الدفع بعد تسجيل الدخول وبعد جاهزية السوق."
                : "Paid checkout unlocks when you are signed in and the market is ready for sandbox or production payment."}
            </p>
          ) : canSandboxCheckout && !canProductionCheckout ? (
            <p className="checkout-hint">
              Sandbox checkout is enabled for this market. You’ll be sent to
              MyFatoorah’s demo payment page (test cards only).
            </p>
          ) : null}
          {error ? <p className="checkout-alert">{error}</p> : null}
        </div>

        <aside className="checkout-summary">
          <p className="checkout-kicker">{ar ? "المراجعة" : "Review"}</p>
          <h2>{ar ? "الحقيبة" : "Bag"}</h2>
          <ul className="checkout-lines">
            {cart.map((l) => (
              <li key={l.variantId} className="checkout-line">
                <Link href={`/product/${l.slug}`} className="checkout-line-image">
                  <img src={l.image} alt="" />
                </Link>
                <div className="min-w-0">
                  <Link href={`/product/${l.slug}`} className="checkout-line-name">
                    {l.name}
                  </Link>
                  <p className="checkout-line-meta">
                    {ar ? "الكمية" : "Qty"} {l.qty}
                  </p>
                </div>
                <span className="checkout-line-total">
                  {formatMoney(l.unitPrice * l.qty, currencyCode)}
                </span>
              </li>
            ))}
          </ul>
          {couponsEnabled ? (
            <div className="checkout-coupon">
              <label htmlFor="checkout-coupon">
                {ar ? "رمز الخصم" : "Promo code"}
              </label>
              <div className="checkout-coupon-row">
                <input
                  id="checkout-coupon"
                  className="checkout-coupon-input"
                  value={couponInput}
                  maxLength={80}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={couponBusy || busy || Boolean(appliedCoupon)}
                  placeholder={ar ? "أدخلي الرمز" : "Enter code"}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    setCouponError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (!appliedCoupon) void applyCoupon();
                    }
                  }}
                />
                {appliedCoupon ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={couponBusy || busy}
                    onClick={() => void removeCoupon()}
                  >
                    {ar ? "إزالة" : "Remove"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={couponBusy || busy || !couponInput.trim()}
                    onClick={() => void applyCoupon()}
                  >
                    {couponBusy
                      ? ar
                        ? "جارٍ التطبيق"
                        : "Applying"
                      : ar
                        ? "تطبيق"
                        : "Apply"}
                  </Button>
                )}
              </div>
              {appliedCoupon ? (
                <p className="checkout-hint">
                  {ar
                    ? `تم تطبيق ${appliedCoupon}.`
                    : `${appliedCoupon} applied.`}
                </p>
              ) : null}
              {couponError ? (
                <p className="checkout-alert">{couponError}</p>
              ) : null}
            </div>
          ) : null}
          <div className="checkout-totals">
            {hasQuote ? (
              <>
                <div>
                  <span>{ar ? "المجموع" : "Subtotal"}</span>
                  <span className="tabular-nums">
                    {formatMoney(quotedSubtotal ?? 0, displayCurrency)}
                  </span>
                </div>
                {quotedDiscount !== null && quotedDiscount > 0 ? (
                  <div>
                    <span>{ar ? "الخصم" : "Discount"}</span>
                    <span className="tabular-nums">
                      −{formatMoney(quotedDiscount, displayCurrency)}
                    </span>
                  </div>
                ) : null}
                <div>
                  <span>{ar ? "الشحن" : "Shipping"}</span>
                  <span className="tabular-nums">
                    {formatMoney(quotedShipping ?? 0, displayCurrency)}
                  </span>
                </div>
                <div>
                  <span>
                    {ar ? "الضريبة" : "Tax"}
                    {taxIncluded
                      ? ar
                        ? " (مشمولة)"
                        : " (included)"
                      : displayTaxStatus &&
                          displayTaxStatus !== "approved_not_enabled"
                        ? ` (${displayTaxStatus.replaceAll("_", " ")})`
                        : quotedTax !== null
                          ? ar
                            ? " (معاينة)"
                            : " (preview)"
                          : ""}
                  </span>
                  <span className="tabular-nums">
                    {quotedTax !== null
                      ? formatMoney(quotedTax, displayCurrency)
                      : "—"}
                  </span>
                </div>
                <div className="is-total">
                  <span>{totalLabel}</span>
                  <span className="tabular-nums">
                    {formatMoney(displayTotal, displayCurrency)}
                  </span>
                </div>
              </>
            ) : (
              <div className="is-total">
                <span>{ar ? "مجموع الحقيبة" : "Bag subtotal"}</span>
                <span className="tabular-nums">
                  {formatMoney(localTotal, displayCurrency)}
                </span>
              </div>
            )}
          </div>
          <Link href="/cart" className="checkout-edit">
            {ar ? "تعديل الحقيبة" : "Edit bag"}
          </Link>
        </aside>
      </form>
    </div>
  );
}
