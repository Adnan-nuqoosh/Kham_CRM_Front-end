export type AccountTab = "profile" | "orders" | "wishlist";

export function accountHref(tab: AccountTab = "profile", orderNumber?: string) {
  if (tab === "orders" && orderNumber) {
    return `/account?tab=orders&order=${encodeURIComponent(orderNumber)}`;
  }
  if (tab === "orders") return "/account?tab=orders";
  if (tab === "wishlist") return "/account?tab=wishlist";
  return "/account";
}

export function wishlistHref(signedIn: boolean, accountsEnabled = true) {
  return signedIn && accountsEnabled ? accountHref("wishlist") : "/wishlist";
}
