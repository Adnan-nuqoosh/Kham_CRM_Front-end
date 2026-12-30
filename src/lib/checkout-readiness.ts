const BLOCKER_COPY: Record<string, { en: string; ar: string }> = {
  PRODUCTION_CHECKOUT_NOT_ENABLED: {
    en: "Live checkout is not enabled yet.",
    ar: "الدفع المباشر غير مفعّل بعد.",
  },
  PAYMENT_PROVIDER_DISABLED: {
    en: "The payment provider is currently disabled.",
    ar: "مزود الدفع غير مفعّل حالياً.",
  },
  CONFIGURED_SHIPPING_ORDERS_DISABLED: {
    en: "Configured shipping orders are not enabled.",
    ar: "طلبات الشحن المضبوطة غير مفعّلة.",
  },
  MARKET_UNAVAILABLE: {
    en: "The selected market is unavailable.",
    ar: "السوق المحدد غير متاح.",
  },
  SHIPPING_NOT_CONFIGURED: {
    en: "Shipping is not configured for this market.",
    ar: "الشحن غير مضبوط لهذا السوق.",
  },
  TAX_POLICY_NOT_APPROVED: {
    en: "Tax policy for this market is not approved yet.",
    ar: "سياسة الضريبة لهذا السوق غير معتمدة بعد.",
  },
  PAYMENT_MARKET_NOT_CONFIGURED: {
    en: "Payment is not configured for this market.",
    ar: "الدفع غير مضبوط لهذا السوق.",
  },
  PAYMENT_WEBHOOK_NOT_CONFIGURED: {
    en: "The payment webhook is not configured.",
    ar: "إشعار الدفع غير مضبوط.",
  },
  PAYMENT_REDIRECT_NOT_CONFIGURED: {
    en: "The payment return URL is not configured.",
    ar: "رابط العودة من الدفع غير مضبوط.",
  },
  STOREFRONT_MIGRATIONS_MISSING: {
    en: "Storefront checkout tables are not ready.",
    ar: "جداول دفع المتجر غير جاهزة.",
  },
  SANDBOX_CHECKOUT_DISABLED: {
    en: "Sandbox checkout is not enabled.",
    ar: "الدفع التجريبي غير مفعّل.",
  },
  SANDBOX_PROVIDER_DISABLED: {
    en: "The sandbox payment provider is disabled.",
    ar: "مزود الدفع التجريبي غير مفعّل.",
  },
  SANDBOX_WEBHOOK_DISABLED: {
    en: "The sandbox payment webhook is disabled.",
    ar: "إشعار الدفع التجريبي غير مفعّل.",
  },
  SANDBOX_TOKEN_MISSING: {
    en: "The sandbox payment token is missing.",
    ar: "رمز الدفع التجريبي غير موجود.",
  },
  SANDBOX_WEBHOOK_SECRET_MISSING: {
    en: "The sandbox webhook secret is missing.",
    ar: "سر إشعار الدفع التجريبي غير موجود.",
  },
  SANDBOX_REDIRECT_NOT_CONFIGURED: {
    en: "The sandbox payment return URL is not configured.",
    ar: "رابط العودة من الدفع التجريبي غير مضبوط.",
  },
};

export function checkoutBlockerMessage(code: string, ar: boolean): string {
  const copy = BLOCKER_COPY[code];
  if (copy) return ar ? copy.ar : copy.en;
  return code.replaceAll("_", " ").toLowerCase();
}

export function checkoutBlockerMessages(
  codes: string[] | null | undefined,
  ar: boolean,
): string[] {
  return (codes ?? [])
    .map((code) => String(code).trim())
    .filter(Boolean)
    .map((code) => checkoutBlockerMessage(code, ar));
}
