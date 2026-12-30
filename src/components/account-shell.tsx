"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { accountHref, type AccountTab } from "@/lib/account-href";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
  return (letters || "K").toUpperCase();
}

export function AccountShell({
  displayName,
  email,
  active,
  ar,
  wishlistEnabled = true,
  onSignOut,
  children,
}: {
  displayName: string;
  email: string;
  active: AccountTab;
  ar: boolean;
  wishlistEnabled?: boolean;
  onSignOut: () => void;
  children: ReactNode;
}) {
  return (
    <div className="account-profile">
      <aside className="account-panel account-profile-side">
        <div className="account-identity">
          <div className="account-avatar" aria-hidden>
            {initials(displayName || email)}
          </div>
          <div className="min-w-0">
            <p className="account-identity-name">{displayName}</p>
            <p className="account-identity-email">{email}</p>
          </div>
        </div>
        <nav className="account-nav" aria-label={ar ? "الحساب" : "Account"}>
          <Link
            href={accountHref("profile")}
            className={active === "profile" ? "is-active" : undefined}
          >
            {ar ? "الملف الشخصي" : "Profile"}
          </Link>
          <Link
            href={accountHref("orders")}
            className={active === "orders" ? "is-active" : undefined}
          >
            {ar ? "طلباتي" : "My orders"}
          </Link>
          {wishlistEnabled !== false ? (
            <Link
              href={accountHref("wishlist")}
              className={active === "wishlist" ? "is-active" : undefined}
            >
              {ar ? "المفضلة" : "Wishlist"}
            </Link>
          ) : null}
          <button type="button" onClick={onSignOut}>
            {ar ? "خروج" : "Sign out"}
          </button>
        </nav>
      </aside>
      <div className="account-profile-main">{children}</div>
    </div>
  );
}
