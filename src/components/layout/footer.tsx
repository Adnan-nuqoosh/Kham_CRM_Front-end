"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { friendlyApiError, storeApi } from "@/lib/api";
import { useCatalog } from "@/lib/catalog-data";
import { t } from "@/lib/i18n";
import { useShop } from "@/lib/store";
import { cn } from "@/lib/utils";
import { KRingSpinner } from "@/components/section-loaders";
import {
  hasErrors,
  sanitizeEmail,
  validateNewsletter,
} from "@/lib/validation";
export function Footer() {
  const pathname = usePathname();
  const locale = useShop((s) => s.locale);
  const { categories, brands } = useCatalog();
  const copy = t(locale);
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nlError, setNlError] = useState<string | null>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const hideTopMargin = pathname === "/ritual" || pathname === "/";

  useLayoutEffect(() => {
    const node = logoRef.current;
    if (!node) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      frame = 0;
      if (reduceMotion.matches) {
        node.style.setProperty("--footer-logo-progress", "1");
        return;
      }
      const rect = node.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const range = Math.max(Math.min(rect.height * 1.75, viewport * 0.92), 1);
      const raw = (viewport - rect.top) / range;
      let progress = Math.min(1, Math.max(0, raw));
      const atBottom =
        window.scrollY + viewport >= document.documentElement.scrollHeight - 2;
      if (atBottom) progress = 1;
      node.style.setProperty("--footer-logo-progress", progress.toFixed(3));
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reduceMotion.addEventListener("change", update);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduceMotion.removeEventListener("change", update);
    };
  }, [pathname]);
  const shopLinks =
    categories.length > 0
      ? categories.slice(0, 6).map((c) => ({
          id: c.id,
          href: `/shop?category=${c.id}`,
          label: c.label,
          labelAr: c.labelAr,
        }))
      : brands.slice(0, 6).map((b) => ({
          id: b.slug,
          href: `/brands/${b.slug}`,
          label: b.name,
          labelAr: b.nameAr,
        }));

  return (
    <footer
      className={cn(
        "bg-[#44583D] text-[#F6F3EE]",
        !hideTopMargin && "mt-20",
      )}
    >
      <div className="mx-auto grid max-w-[1600px] gap-12 px-[15px] py-16 lg:grid-cols-4 lg:gap-16 lg:py-20">
        <div className="w-full">
          <p className="font-display text-[2rem] leading-[1.1] text-[#F6F3EE] sm:text-[2.35rem] lg:text-[2.6rem]">
            {locale === "ar"
              ? "أصيلة دائماً. منتقاة دائماً."
              : "Always authentic. Always curated."}
          </p>
          <p className="mt-6 w-full text-sm leading-relaxed text-[#F6F3EE]/75 lg:max-w-xs">
            {locale === "ar"
              ? "سوق مختارة للجمال والعافية من مصر والمغرب والعالم."
              : "A curated marketplace of authentic beauty, wellness and lifestyle from Egypt, Morocco and around the world."}
          </p>
        </div>
        <div className="grid w-full grid-cols-2 gap-8 lg:contents">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D7C1AA]">
              {copy.shop}
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-[#F6F3EE]/80">
              {shopLinks.map((c) => (
                <li key={c.id}>
                  <Link
                    href={c.href}
                    className="transition-colors hover:text-[#D7C1AA]"
                  >
                    {locale === "ar" ? c.labelAr : c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D7C1AA]">
              {locale === "ar" ? "البيت" : "House"}
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-[#F6F3EE]/80">
              <li>
                <Link href="/about" className="transition-colors hover:text-[#D7C1AA]">
                  {copy.about}
                </Link>
              </li>
              <li>
                <Link href="/rituals" className="transition-colors hover:text-[#D7C1AA]">
                  {copy.rituals}
                </Link>
              </li>
              <li>
                <Link href="/edit" className="transition-colors hover:text-[#D7C1AA]">
                  {copy.edit}
                </Link>
              </li>
              <li>
                <Link
                  href="/community"
                  className="transition-colors hover:text-[#D7C1AA]"
                >
                  {copy.community}
                </Link>
              </li>
              <li>
                <Link
                  href="/for-brands"
                  className="transition-colors hover:text-[#D7C1AA]"
                >
                  {copy.forBrands}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="w-full">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D7C1AA]">
            {locale === "ar" ? "رسالة خام" : "The KHAM letter"}
          </p>
          <p className="mt-5 text-sm leading-relaxed text-[#F6F3EE]/75">
            {locale === "ar"
              ? "طقوس، إطلاقات، وقصص البيت — مرة في الشهر."
              : "Rituals, launches and house stories — once a month."}
          </p>
          {done ? (
            <p className="mt-5 text-sm text-[#F6F3EE]">
              Welcome. We'll write when it matters.
            </p>
          ) : (
            <form
              className="mt-5 flex gap-2"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const next = validateNewsletter(email);
                if (hasErrors(next)) {
                  setNlError(next.email);
                  return;
                }
                setBusy(true);
                setNlError(null);
                void storeApi
                  .newsletterSubscribe(email.trim())
                  .then(() => setDone(true))
                  .catch((err) =>
                    setNlError(
                      friendlyApiError(
                        err,
                        "We couldn’t subscribe that email. Please try again.",
                      ),
                    ),
                  )
                  .finally(() => setBusy(false));
              }}
            >
              <label className="relative flex-1">
                <Mail className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[#F6F3EE]/45" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(sanitizeEmail(e.target.value));
                    if (nlError) setNlError(null);
                  }}
                  placeholder="email"
                  aria-invalid={Boolean(nlError)}
                  className={cn(
                    "h-11 w-full rounded-full border bg-[#F6F3EE]/8 ps-10 pe-4 text-sm text-[#F6F3EE] outline-none placeholder:text-[#F6F3EE]/40",
                    nlError
                      ? "border-[#D7C1AA]"
                      : "border-[#F6F3EE]/20 focus:border-[#D7C1AA]",
                  )}
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className={
                  busy
                    ? "kham-cta is-processing inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.16em]"
                    : "kham-cta inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.16em] disabled:opacity-50"
                }
              >
                {busy ? <KRingSpinner size={20} tone="cream" /> : "Join"}
              </button>
            </form>
          )}
          {nlError ? (
            <p className="mt-2 text-xs text-[#D7C1AA]">{nlError}</p>
          ) : null}
          <a
            href="https://instagram.com/khamcairo"
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-sm text-[#F6F3EE]/75 transition-colors hover:text-[#D7C1AA]"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            @khamcairo
          </a>
        </div>
      </div>
      <div
        ref={logoRef}
        className="footer-logo-reveal flex justify-center px-[15px] pb-10 pt-2"
      >
        <Link href="/" aria-label="KHAM Cairo home">
          <img
            src="/brand/kham-cairo-white.png"
            alt="KHAM Cairo"
            className="h-auto w-[300px] sm:w-[400px] lg:w-[560px]"
          />
        </Link>
      </div>
      <div className="border-t border-[#D7C1AA]/25 px-[15px] py-5 text-[11px] tracking-[0.08em] text-[#F6F3EE]/55">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <p>© 2026 KHAM Cairo. Cairo, Egypt.</p>
          <p>Always authentic. Always curated.</p>
        </div>
      </div>
    </footer>
  );
}
