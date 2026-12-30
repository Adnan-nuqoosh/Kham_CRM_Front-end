"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";

const TOKEN_KEY = "kham-newsletter-unsubscribe-token";

function rememberUnsubscribeToken(fromUrl: string) {
  if (fromUrl) {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(TOKEN_KEY, fromUrl);
    }
    return fromUrl;
  }
  if (typeof window !== "undefined") {
    return sessionStorage.getItem(TOKEN_KEY) ?? "";
  }
  return "";
}
import {
  ButtonBusy,
  processingLabel,
  SectionLoader,
} from "@/components/section-loaders";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { friendlyApiError, storeApi } from "@/lib/api";
import { useHydrated, useShop } from "@/lib/store";

export default function NewsletterUnsubscribePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1600px] px-[15px] py-10">
          <SectionLoader label="Loading unsubscribe" />
        </div>
      }
    >
      <NewsletterUnsubscribeContent />
    </Suspense>
  );
}

function NewsletterUnsubscribeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";

  const tokenFromUrl = (searchParams.get("token") ?? "").trim();
  const [token] = useState(() => rememberUnsubscribeToken(tokenFromUrl));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tokenFromUrl) {
      router.replace("/newsletter/unsubscribe");
    }
  }, [router, tokenFromUrl]);

  const tokenReady = token.length === 64;
  const title = ar ? "إلغاء الاشتراك" : "Unsubscribe";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tokenReady || busy) return;
    setBusy(true);
    setError(null);
    try {
      await storeApi.newsletterUnsubscribe(token);
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(TOKEN_KEY);
      }
      setDone(true);
    } catch (err) {
      setError(
        friendlyApiError(
          err,
          ar
            ? "تعذر إلغاء الاشتراك. حاول مرة أخرى."
            : "We couldn’t process this unsubscribe request. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={title}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: title },
        ]}
      />

      <section className="account-panel mx-auto mt-10 max-w-xl">
        {done ? (
          <>
            <h2>{ar ? "تم إلغاء الاشتراك" : "You’re unsubscribed"}</h2>
            <p className="account-muted">
              {ar
                ? "لن نرسل رسائل النشرة إلى هذا البريد إلا إذا اشتركتِ مرة أخرى."
                : "We will stop sending newsletter emails for this request. You can subscribe again from the footer at any time."}
            </p>
            <div className="account-form-actions mt-6">
              <Link href="/" className="kham-cta account-save">
                {ar ? "العودة إلى الدار" : "Back to the house"}
              </Link>
            </div>
          </>
        ) : !tokenReady ? (
          <>
            <h2>{ar ? "الرابط غير صالح" : "Unsubscribe link missing"}</h2>
            <p className="account-muted">
              {ar
                ? "افتحي رابط إلغاء الاشتراك من رسالة البريد."
                : "Open the unsubscribe link from your newsletter email."}
            </p>
            <div className="account-form-actions mt-6">
              <Link href="/" className="kham-cta account-save">
                {ar ? "العودة إلى الدار" : "Back to the house"}
              </Link>
            </div>
          </>
        ) : (
          <>
            <h2>{ar ? "إيقاف رسائل النشرة" : "Stop newsletter emails"}</h2>
            <p className="account-muted">
              {ar
                ? "أكّدي إلغاء الاشتراك حتى لا تصلك رسائل النشرة لاحقاً."
                : "Confirm unsubscribe so this address no longer receives the KHAM letter."}
            </p>
            {error ? <p className="account-alert mt-4">{error}</p> : null}
            <form className="account-form mt-6" onSubmit={onSubmit}>
              <div className="account-form-actions">
                <button
                  type="submit"
                  className="kham-cta account-save"
                  disabled={busy}
                >
                  {busy ? (
                    <ButtonBusy label={processingLabel(Boolean(ar))} />
                  ) : ar ? (
                    "إلغاء الاشتراك"
                  ) : (
                    "Unsubscribe"
                  )}
                </button>
                <Link href="/" className="account-ghost">
                  {ar ? "الإبقاء على الاشتراك" : "Keep me subscribed"}
                </Link>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
