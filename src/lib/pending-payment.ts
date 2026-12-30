const ORDER_KEY = "kham:pending_payment_order";
const URL_KEY = "kham:pending_payment_url";

const ORDER_QUERY_KEYS = [
  "order",
  "order_number",
  "orderNumber",
  "customerReference",
  "CustomerReference",
  "externalIdentifier",
  "ExternalIdentifier",
] as const;

const ORDER_NUMBER_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$/;

export function rememberPendingPayment(
  orderNumber: string,
  paymentUrl?: string | null,
) {
  if (typeof window === "undefined") return;
  const safeOrder = sanitizeOrderNumber(orderNumber);
  if (!safeOrder) return;
  try {
    sessionStorage.setItem(ORDER_KEY, safeOrder);
    if (paymentUrl) sessionStorage.setItem(URL_KEY, paymentUrl);
    else sessionStorage.removeItem(URL_KEY);
  } catch {
    /* ignore quota / private mode */
  }
}

export function readPendingPaymentOrder(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sanitizeOrderNumber(sessionStorage.getItem(ORDER_KEY));
  } catch {
    return null;
  }
}

export function clearPendingPayment() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(ORDER_KEY);
    sessionStorage.removeItem(URL_KEY);
  } catch {
    /* ignore */
  }
}

export function sanitizeOrderNumber(
  value: string | null | undefined,
): string | null {
  const trimmed = String(value ?? "").trim();
  if (!trimmed || !ORDER_NUMBER_RE.test(trimmed)) return null;
  return trimmed;
}

export function orderNumberFromSearchParams(params: {
  get(name: string): string | null;
}): string | null {
  for (const key of ORDER_QUERY_KEYS) {
    const found = sanitizeOrderNumber(params.get(key));
    if (found) return found;
  }
  return null;
}

export function httpsPaymentUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function isPendingPaymentStatus(status?: string | null) {
  const value = String(status ?? "").toLowerCase();
  return value === "" || value === "pending" || value === "authorized";
}
