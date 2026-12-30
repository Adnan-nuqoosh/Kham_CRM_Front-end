"use client";

import { useEffect, useState } from "react";
import { storeApi } from "@/lib/api";
import {
  cartShippingMessage,
  cartShippingProgress,
  parseMoney,
  quoteCityForMarket,
  type CartShippingQuote,
} from "@/lib/cart-shipping";
import { formatMoney } from "@/lib/money";
import {
  defaultCityForMarket,
  getStoreMarketByCode,
  resolveMarketId,
} from "@/lib/markets";
import { cartTotal, useShop, type CartLine } from "@/lib/store";

export function useCartShipping(cart: CartLine[]) {
  const locale = useShop((s) => s.locale);
  const marketCode = useShop((s) => s.marketCode);
  const bootstrapMarkets = useShop((s) => s.bootstrapMarkets);
  const ar = locale === "ar";
  const market = getStoreMarketByCode(marketCode);
  const [hasRules, setHasRules] = useState(true);
  const [quote, setQuote] = useState<CartShippingQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(cart.length > 0);

  useEffect(() => {
    if (cart.length === 0) {
      setQuote(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        await bootstrapMarkets();
        const marketId = resolveMarketId(marketCode);
        const country = (
          getStoreMarketByCode(marketCode).countryCode || marketCode
        ).toUpperCase();
        const destinations = await storeApi.destinations(marketId);
        if (cancelled) return;
        const rules = Boolean(destinations.data.has_shipping_rules);
        setHasRules(rules);
        if (!rules) {
          setQuote(null);
          setError(null);
          return;
        }
        const city = quoteCityForMarket(
          destinations.data.cities ?? [],
          Boolean(destinations.data.other_cities_supported),
          defaultCityForMarket(marketCode),
        );
        const res = await storeApi.quote({
          market_id: marketId,
          items: cart.map((line) => ({
            variant_id: line.variantId,
            quantity: line.qty,
          })),
          shipping_address: {
            country_code: country,
            city,
          },
        });
        if (cancelled) return;
        const shipping = res.data.shipping ?? {};
        setQuote({
          currency:
            res.data.currency_code ||
            destinations.data.currency_code ||
            market.currencyCode,
          countryCode: country,
          city,
          subtotal:
            parseMoney(res.data.net_subtotal ?? res.data.subtotal) ??
            cartTotal(cart),
          shippingTotal: parseMoney(shipping.shipping_total),
          threshold: parseMoney(shipping.free_shipping_threshold),
          freeApplied: Boolean(shipping.free_shipping_applied),
        });
        setError(null);
      } catch {
        if (cancelled) return;
        setQuote(null);
        setError(
          ar
            ? "تعذر تحميل رسوم التوصيل لهذا السوق."
            : "Could not load delivery rates for this market.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ar, bootstrapMarkets, cart, market.currencyCode, marketCode]);

  const currency = quote?.currency || market.currencyCode;
  const subtotal = quote?.subtotal ?? cartTotal(cart);
  const threshold = quote?.threshold ?? null;
  const message = cartShippingMessage({
    ar,
    marketName: market.name,
    currency,
    formatMoney,
    hasRules,
    quote,
    error,
  });

  return {
    loading,
    message,
    currency,
    progress: cartShippingProgress(subtotal, threshold),
    showProgress: threshold != null && threshold > 0,
    unlocked: Boolean(
      quote &&
        (quote.freeApplied ||
          (threshold != null && subtotal >= threshold)),
    ),
  };
}
