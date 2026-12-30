export type CartShippingQuote = {
  currency: string;
  countryCode: string;
  city: string;
  subtotal: number;
  shippingTotal: number | null;
  threshold: number | null;
  freeApplied: boolean;
};

export function parseMoney(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

export function quoteCityForMarket(
  cities: string[],
  otherCitiesSupported: boolean,
  fallbackCity: string,
) {
  if (cities[0]) return cities[0];
  if (otherCitiesSupported && fallbackCity) return fallbackCity;
  return fallbackCity;
}

export function cartShippingProgress(
  subtotal: number,
  threshold: number | null,
) {
  if (threshold == null || threshold <= 0) return 0;
  return Math.min(100, (Math.max(0, subtotal) / threshold) * 100);
}

export function cartShippingRemain(
  subtotal: number,
  threshold: number | null,
) {
  if (threshold == null) return null;
  return Math.max(0, threshold - subtotal);
}

export function cartShippingMessage(opts: {
  ar: boolean;
  marketName: string;
  currency: string;
  formatMoney: (amount: number, currency: string) => string;
  hasRules: boolean;
  quote: CartShippingQuote | null;
  error?: string | null;
}) {
  if (opts.error) return opts.error;
  if (!opts.hasRules) {
    return opts.ar
      ? `الشحن غير مُعد بعد لسوق ${opts.marketName}.`
      : `Shipping is not configured for ${opts.marketName} yet.`;
  }
  if (!opts.quote) {
    return opts.ar
      ? `جارٍ التحقق من رسوم التوصيل في ${opts.marketName}.`
      : `Checking delivery rates for ${opts.marketName}.`;
  }

  const remain = cartShippingRemain(opts.quote.subtotal, opts.quote.threshold);
  if (opts.quote.threshold != null) {
    if (remain === 0 || opts.quote.freeApplied) {
      return opts.ar
        ? `لقد حصلت على التوصيل المجاني في ${opts.marketName}.`
        : `You have unlocked free delivery in ${opts.marketName}.`;
    }
    return opts.ar
      ? `تبقى ${opts.formatMoney(remain ?? 0, opts.currency)} للتوصيل المجاني في ${opts.marketName}.`
      : `You are ${opts.formatMoney(remain ?? 0, opts.currency)} away from free delivery in ${opts.marketName}.`;
  }

  if (opts.quote.shippingTotal != null) {
    return opts.ar
      ? `التوصيل في ${opts.marketName}: ${opts.formatMoney(opts.quote.shippingTotal, opts.currency)}.`
      : `Delivery in ${opts.marketName} is ${opts.formatMoney(opts.quote.shippingTotal, opts.currency)}.`;
  }

  return opts.ar
    ? `تُحسب رسوم التوصيل حسب مدينة ${opts.marketName}.`
    : `Delivery is calculated for your city in ${opts.marketName}.`;
}
