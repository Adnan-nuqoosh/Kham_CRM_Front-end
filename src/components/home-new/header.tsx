"use client";

import Link from "next/link";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useCatalog } from "@/lib/catalog-data";
import { marketSelectOptions } from "@/lib/markets";
import { wishlistHref } from "@/lib/account-href";
import { cartCount, useHydrated, useShop } from "@/lib/store";
import { KhamLockup } from "@/components/home-new/lockup";
import {
  HomeNewMegaMenu,
  HomeNewSimpleMenu,
} from "@/components/home-new/mega-menu";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

function openSearch() {
  window.dispatchEvent(new Event("kham:open-search"));
}
function openSignIn() {
  window.dispatchEvent(new Event("kham:open-signin"));
}
function openCart() {
  window.dispatchEvent(new Event("kham:open-cart"));
}

export function HomeNewTopBar({ solid = false }: { solid?: boolean }) {
  const locale = useShop((s) => s.locale);
  const setLocale = useShop((s) => s.setLocale);
  const marketCode = useShop((s) => s.marketCode);
  const setMarketCode = useShop((s) => s.setMarketCode);
  const marketSwitching = useShop((s) => s.marketSwitching);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";

  return (
    <div
      className={
        solid
          ? "relative z-50 bg-[#44583D] text-white"
          : "relative z-50 bg-[#44583D]/35 text-white backdrop-blur-md"
      }
    >
      <div
        dir="ltr"
        className="relative mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-[15px] py-[10px] text-[12px]"
      >
        <div className="flex min-w-0 items-center gap-4">
          <Select
            label="Market"
            tone="light"
            value={hydrated ? marketCode : "EG"}
            disabled={marketSwitching}
            onChange={(value) => {
              void setMarketCode(value);
            }}
            options={marketSelectOptions()}
            triggerClassName="text-[12px] tracking-normal text-white hover:text-[#D7C1AA]"
          />
          <span className="h-3 w-px bg-white/35" />
          <button
            type="button"
            onClick={() => {
              void setLocale(locale === "en" ? "ar" : "en");
            }}
            className="hover:text-[#D7C1AA]"
          >
            {hydrated && locale === "ar" ? "English" : "العربية"}
          </button>
        </div>
        <p className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 truncate text-center md:block">
          {ar
            ? "توصيل مجاني في مصر فوق ١٠٠٠ جنيه"
            : "Free delivery in Egypt over EGP 1,000"}
        </p>
        <a
          href="https://instagram.com"
          target="_blank"
          rel="noreferrer"
          aria-label="Instagram @khamcairo"
          className="inline-flex items-center gap-1.5 text-white transition hover:text-[#D7C1AA]"
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
            <rect x="4" y="4" width="16" height="16" rx="4" />
            <circle cx="12" cy="12" r="3.2" />
            <circle cx="16.6" cy="7.4" r="0.7" fill="currentColor" stroke="none" />
          </svg>
          <span>@khamcairo</span>
        </a>
      </div>
    </div>
  );
}

type NavItem = {
  label: string;
  labelAr: string;
  href?: string;
  children?: { href: string; label: string; labelAr: string }[];
};

export function HomeNewHeader({ bordered = false }: { bordered?: boolean }) {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { categories } = useCatalog();
  const cart = useShop((s) => s.cart);
  const wishlist = useShop((s) => s.wishlist);
  const user = useShop((s) => s.user);
  const token = useShop((s) => s.token);
  const accountsEnabled = useShop((s) => s.customerAccountsEnabled);
  const wishlistEnabled = useShop((s) => s.wishlistEnabled);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>(null);
  const bagCount = hydrated ? cartCount(cart) : 0;
  const wishCount = hydrated ? wishlist.length : 0;

  const parentCategories = categories.filter((c) => c.parentId == null);
  const collectionLinks =
    parentCategories.length > 0
      ? parentCategories.slice(0, 8).map((c) => ({
          href: `/shop?category=${c.id}`,
          label: c.label,
          labelAr: c.labelAr,
        }))
      : [
          { href: "/shop", label: "Shop all", labelAr: "تسوق الكل" },
          { href: "/brands", label: "Brands", labelAr: "العلامات" },
          { href: "/rituals", label: "Rituals", labelAr: "الطقوس" },
        ];
  const shopMenuOpen = openMenu === "Collections";

  const nav: NavItem[] = [
    {
      label: "Collections",
      labelAr: "المجموعات",
      href: "/shop",
      children: collectionLinks,
    },
    { label: "Rituals", labelAr: "الطقوس", href: "/rituals" },
    { label: "KHAM Edit", labelAr: "تحرير خام", href: "/edit" },
    { label: "For Brands", labelAr: "للعلامات", href: "/for-brands" },
    {
      label: "The House",
      labelAr: "الدار",
      children: [
        { href: "/about", label: "About", labelAr: "عن خام" },
        { href: "/community", label: "Community", labelAr: "المجتمع" },
      ],
    },
  ];

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) {
      setMobileSection(null);
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    function onResize() {
      if (window.innerWidth >= 1280) setMobileOpen(false);
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={
          bordered
            ? "relative z-40 border-b border-[#D7C1AA] bg-white"
            : "relative z-40 border-b border-white/40 bg-white"
        }
        onMouseLeave={() => setOpenMenu(null)}
      >
        <div className="mx-auto grid max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center justify-items-center gap-3 px-[15px] py-[10px]">
          <div className="flex w-full items-center justify-self-start gap-2">
            <button
              type="button"
              className="grid size-10 place-items-center text-[#44583D] xl:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls="home-new-mobile-nav"
            >
              <Menu className="size-5" strokeWidth={1.5} />
            </button>
            <nav className="hidden items-center gap-5 xl:flex xl:gap-7">
              {nav.map((item) => (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => item.children && setOpenMenu(item.label)}
                  onFocus={() => item.children && setOpenMenu(item.label)}
                >
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="home-new-header-link inline-flex items-center gap-1 text-[14px] text-[#44583D]"
                    >
                      {ar ? item.labelAr : item.label}
                      {item.children ? (
                        <ChevronDown className="size-3.5" strokeWidth={1.6} />
                      ) : null}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="home-new-header-link inline-flex items-center gap-1 text-[14px] text-[#44583D]"
                      onClick={() => setOpenMenu(item.label)}
                    >
                      {ar ? item.labelAr : item.label}
                      <ChevronDown className="size-3.5" strokeWidth={1.6} />
                    </button>
                  )}
                  {item.children &&
                  openMenu === item.label &&
                  item.label !== "Collections" ? (
                    <div className="absolute start-0 top-full z-50 pt-3">
                      <HomeNewSimpleMenu
                        ar={ar}
                        items={item.children}
                        onNavigate={() => setOpenMenu(null)}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </nav>
          </div>

          <KhamLockup />

          <div className="flex w-full items-center justify-end justify-self-end gap-3 text-[#44583D] sm:gap-4">
            <button type="button" onClick={openSearch} aria-label="Search" className="grid size-9 place-items-center">
              <Search className="size-[18px]" strokeWidth={1.5} />
            </button>
            {accountsEnabled ? (
              <button
                type="button"
                onClick={openSignIn}
                aria-label={hydrated && user ? `Account: ${user.name}` : "Account"}
                className="hidden size-9 place-items-center sm:grid"
              >
                <User className="size-[18px]" strokeWidth={1.5} />
              </button>
            ) : null}
            {wishlistEnabled ? (
              <Link
                href={wishlistHref(Boolean(hydrated && token), accountsEnabled)}
                aria-label="Wishlist"
                className="relative hidden sm:block"
              >
                <Heart className="size-[18px]" strokeWidth={1.5} />
                {wishCount > 0 ? (
                  <span className="absolute -end-2 -top-2 grid size-4 place-items-center rounded-full bg-[#44583D] text-[9px] text-white">
                    {wishCount}
                  </span>
                ) : null}
              </Link>
            ) : null}
            <button type="button" onClick={openCart} aria-label="Open bag" className="relative">
              <ShoppingBag className="size-[18px]" strokeWidth={1.5} />
              <span className="absolute -end-2 -top-2 grid size-4 place-items-center rounded-full bg-[#44583D] text-[9px] text-white">
                {bagCount}
              </span>
            </button>
          </div>
        </div>
        {shopMenuOpen ? (
          <div className="absolute inset-x-0 top-full z-50 hidden px-[15px] pt-3 xl:block">
            <div className="mx-auto max-w-[1600px]">
              <HomeNewMegaMenu ar={ar} onNavigate={() => setOpenMenu(null)} />
            </div>
          </div>
        ) : null}
      </header>

      <button
        type="button"
        className={cn("home-new-mobile-backdrop xl:hidden", mobileOpen && "is-open")}
        aria-label={ar ? "إغلاق القائمة" : "Close menu"}
        tabIndex={mobileOpen ? 0 : -1}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        id="home-new-mobile-nav"
        className={cn("home-new-mobile-nav xl:hidden", mobileOpen && "is-open")}
        inert={!mobileOpen ? true : undefined}
        aria-hidden={!mobileOpen}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <KhamLockup />
          <button
            type="button"
            className="grid size-10 place-items-center text-[#44583D]"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-2">
          {nav.map((item) => {
            const sectionOpen = mobileSection === item.label;
            const children = item.children
              ? [
                  ...(item.href &&
                  !item.children.some((child) => child.href === item.href)
                    ? [
                        {
                          href: item.href,
                          label: "Shop all",
                          labelAr: "تسوق الكل",
                        },
                      ]
                    : []),
                  ...item.children,
                ]
              : [];

            return (
              <div key={item.label} className="border-b border-[#D7C1AA]/70 py-3">
                {item.children ? (
                  <>
                    <button
                      type="button"
                      className="home-new-mobile-parent"
                      aria-expanded={sectionOpen}
                      onClick={() =>
                        setMobileSection((current) =>
                          current === item.label ? null : item.label,
                        )
                      }
                    >
                      <span
                        className="text-2xl text-[#44583D]"
                        style={{ fontFamily: '"Liberation Serif", serif' }}
                      >
                        {ar ? item.labelAr : item.label}
                      </span>
                      <ChevronDown
                        className={cn(
                          "home-new-mobile-chevron size-4 text-[#44583D]",
                          sectionOpen && "is-open",
                        )}
                        strokeWidth={1.6}
                      />
                    </button>
                    <div
                      className={cn(
                        "home-new-mobile-sub",
                        sectionOpen && "is-open",
                      )}
                    >
                      <div className="home-new-mobile-sub-inner">
                        {children.map((child) => (
                          <Link
                            key={child.href + child.label}
                            href={child.href}
                            onClick={() => setMobileOpen(false)}
                            className="block py-1.5 text-sm text-[#44583D]/80"
                          >
                            {ar ? child.labelAr : child.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </>
                ) : item.href ? (
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="text-2xl text-[#44583D]"
                    style={{ fontFamily: '"Liberation Serif", serif' }}
                  >
                    {ar ? item.labelAr : item.label}
                  </Link>
                ) : null}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
