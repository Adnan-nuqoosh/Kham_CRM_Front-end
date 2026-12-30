"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { AccountOrderDetail } from "@/components/account-order-detail";
import { AccountOrdersPanel } from "@/components/account-orders-panel";
import { AccountShell } from "@/components/account-shell";
import { AccountWishlistPanel } from "@/components/account-wishlist-panel";
import { FieldError } from "@/components/field-error";
import { ButtonBusy, processingLabel, SectionLoader } from "@/components/section-loaders";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { type AccountTab } from "@/lib/account-href";
import {
  friendlyApiError,
  storeApi,
  type StorefrontAddress,
  type StorefrontCustomer,
} from "@/lib/api";
import { customerToUser, useHydrated, useShop } from "@/lib/store";
import {
  hasErrors,
  isPersonName,
  isPhone,
  requiredText,
  sanitizePersonName,
  sanitizePhone,
  type FieldErrors,
} from "@/lib/validation";

type AddressDraft = {
  first_name: string;
  last_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country_code: string;
  is_default: boolean;
};

const emptyAddress = (country: string): AddressDraft => ({
  first_name: "",
  last_name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  country_code: country,
  is_default: false,
});

function countryForMarket(marketCode: string) {
  if (marketCode === "AE") return "AE";
  if (marketCode === "SA") return "SA";
  return "EG";
}

export default function AccountProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1600px] px-[15px] py-10">
          <SectionLoader label="Loading account" />
        </div>
      }
    >
      <AccountProfileContent />
    </Suspense>
  );
}

function AccountProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useShop((s) => s.token);
  const user = useShop((s) => s.user);
  const locale = useShop((s) => s.locale);
  const accountsEnabled = useShop((s) => s.customerAccountsEnabled);
  const wishlistEnabled = useShop((s) => s.wishlistEnabled);
  const marketCode = useShop((s) => s.marketCode);
  const setSession = useShop((s) => s.setSession);
  const signOut = useShop((s) => s.signOut);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const orderNumber = searchParams.get("order")?.trim() || "";
  const tabParam = searchParams.get("tab");
  const tab: AccountTab =
    orderNumber || tabParam === "orders"
      ? "orders"
      : tabParam === "wishlist"
        ? "wishlist"
        : "profile";
  const title =
    tab === "orders"
      ? orderNumber || (ar ? "طلباتي" : "My orders")
      : tab === "wishlist"
        ? ar
          ? "المفضلة"
          : "Wishlist"
        : ar
          ? "حسابي"
          : "My profile";

  const [customer, setCustomer] = useState<StorefrontCustomer | null>(null);
  const [addresses, setAddresses] = useState<StorefrontAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileErrors, setProfileErrors] = useState<FieldErrors>({});
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({});
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<AddressDraft>(
    emptyAddress(countryForMarket(marketCode)),
  );
  const [addressErrors, setAddressErrors] = useState<FieldErrors>({});
  const [addressBusy, setAddressBusy] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  useEffect(() => {
    if (!wishlistEnabled && tab === "wishlist") {
      router.replace("/account");
    }
  }, [router, tab, wishlistEnabled]);

  useEffect(() => {
    if (!accountsEnabled || !token || tab !== "profile") {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void Promise.all([storeApi.me(), storeApi.addresses()])
      .then(([me, list]) => {
        if (cancelled) return;
        setCustomer(me.data);
        setFirstName(me.data.first_name || "");
        setLastName(me.data.last_name || "");
        setPhone(me.data.phone || "");
        setAddresses(list.data ?? []);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(friendlyApiError(err, "Could not load your profile."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accountsEnabled, token, tab]);

  const displayName = useMemo(() => {
    if (customer) {
      return (
        customer.full_name?.trim() ||
        [customer.first_name, customer.last_name].filter(Boolean).join(" ")
      );
    }
    return user?.name?.trim() || "";
  }, [customer, user]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMessage(null);
    setProfileError(null);
    const next: FieldErrors = {};
    const firstErr = requiredText(firstName, ar ? "الاسم الأول" : "First name", {
      min: 1,
      max: 100,
    });
    if (firstErr) next.firstName = firstErr;
    else if (!isPersonName(firstName)) {
      next.firstName = ar
        ? "الاسم الأول يمكن أن يحتوي على حروف فقط."
        : "First name can only contain letters.";
    }
    if (lastName.trim()) {
      if (lastName.trim().length > 100) {
        next.lastName = ar
          ? "اسم العائلة يجب ألا يتجاوز 100 حرف."
          : "Last name must be at most 100 characters.";
      } else if (!isPersonName(lastName)) {
        next.lastName = ar
          ? "اسم العائلة يمكن أن يحتوي على حروف فقط."
          : "Last name can only contain letters.";
      }
    }
    if (!phone.trim()) next.phone = ar ? "رقم الهاتف مطلوب." : "Phone is required.";
    else if (!isPhone(phone)) {
      next.phone = ar
        ? "أدخل رقم هاتف صالحاً."
        : "Enter a valid phone number using digits only (7–15 digits).";
    }
    setProfileErrors(next);
    if (hasErrors(next) || !token) return;

    setProfileBusy(true);
    try {
      const res = await storeApi.updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim() || null,
        phone: phone.trim(),
      });
      setCustomer(res.data);
      setSession(customerToUser(res.data), token);
      setProfileMessage(ar ? "تم حفظ بياناتك." : "Your details have been saved.");
    } catch (err) {
      setProfileError(friendlyApiError(err, "Could not save your profile."));
    } finally {
      setProfileBusy(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    const next: FieldErrors = {};
    if (!currentPassword) {
      next.currentPassword = ar
        ? "كلمة المرور الحالية مطلوبة."
        : "Current password is required.";
    }
    if (!password) {
      next.password = ar ? "كلمة المرور مطلوبة." : "Password is required.";
    } else if (password.length < 12) {
      next.password = ar
        ? "كلمة المرور يجب ألا تقل عن 12 حرفاً."
        : "Password must be at least 12 characters.";
    }
    if (!passwordConfirm) {
      next.passwordConfirm = ar
        ? "يرجى تأكيد كلمة المرور."
        : "Please confirm your password.";
    } else if (password !== passwordConfirm) {
      next.passwordConfirm = ar
        ? "كلمتا المرور غير متطابقتين."
        : "Passwords do not match.";
    }
    setPasswordErrors(next);
    if (hasErrors(next)) return;

    setPasswordBusy(true);
    try {
      await storeApi.changePassword({
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirm,
      });
      setCurrentPassword("");
      setPassword("");
      setPasswordConfirm("");
      setPasswordMessage(
        ar ? "تم تحديث كلمة المرور." : "Your password has been updated.",
      );
    } catch (err) {
      setPasswordError(friendlyApiError(err, "Could not update your password."));
    } finally {
      setPasswordBusy(false);
    }
  }

  function startCreateAddress() {
    setEditingId("new");
    setDraft({
      ...emptyAddress(countryForMarket(marketCode)),
      first_name: firstName,
      last_name: lastName,
      phone,
      is_default: addresses.length === 0,
    });
    setAddressErrors({});
    setAddressError(null);
  }

  function startEditAddress(address: StorefrontAddress) {
    setEditingId(address.id);
    setDraft({
      first_name: address.first_name || "",
      last_name: address.last_name || "",
      phone: address.phone || "",
      line1: address.line1 || "",
      line2: address.line2 || "",
      city: address.city || "",
      state: address.state || "",
      postal_code: address.postal_code || "",
      country_code: address.country_code || countryForMarket(marketCode),
      is_default: Boolean(address.is_default),
    });
    setAddressErrors({});
    setAddressError(null);
  }

  async function saveAddress(e: FormEvent) {
    e.preventDefault();
    const next: FieldErrors = {};
    if (!draft.first_name.trim()) {
      next.first_name = ar ? "الاسم الأول مطلوب." : "First name is required.";
    }
    if (!draft.line1.trim()) {
      next.line1 = ar ? "العنوان مطلوب." : "Address is required.";
    }
    if (!draft.city.trim()) next.city = ar ? "المدينة مطلوبة." : "City is required.";
    if (!draft.country_code.trim() || draft.country_code.trim().length !== 2) {
      next.country_code = ar ? "رمز الدولة مطلوب." : "Country code is required.";
    }
    setAddressErrors(next);
    if (hasErrors(next)) return;

    setAddressBusy(true);
    setAddressError(null);
    const payload = {
      type: "shipping" as const,
      first_name: draft.first_name.trim(),
      last_name: draft.last_name.trim() || null,
      phone: draft.phone.trim() || null,
      line1: draft.line1.trim(),
      line2: draft.line2.trim() || null,
      city: draft.city.trim(),
      state: draft.state.trim() || null,
      postal_code: draft.postal_code.trim() || null,
      country_code: draft.country_code.trim().toUpperCase(),
      is_default: draft.is_default,
    };
    try {
      if (editingId === "new") {
        await storeApi.createAddress(payload);
      } else if (typeof editingId === "number") {
        await storeApi.updateAddress(editingId, payload);
      }
      const list = await storeApi.addresses();
      setAddresses(list.data ?? []);
      setEditingId(null);
    } catch (err) {
      setAddressError(friendlyApiError(err, "Could not save this address."));
    } finally {
      setAddressBusy(false);
    }
  }

  async function removeAddress(id: number) {
    setAddressBusy(true);
    setAddressError(null);
    try {
      await storeApi.deleteAddress(id);
      setAddresses((current) => current.filter((row) => row.id !== id));
      if (editingId === id) setEditingId(null);
    } catch (err) {
      setAddressError(friendlyApiError(err, "Could not remove this address."));
    } finally {
      setAddressBusy(false);
    }
  }

  async function makeDefault(address: StorefrontAddress) {
    setAddressBusy(true);
    setAddressError(null);
    try {
      await storeApi.updateAddress(address.id, { is_default: true });
      const list = await storeApi.addresses();
      setAddresses(list.data ?? []);
    } catch (err) {
      setAddressError(friendlyApiError(err, "Could not update the default address."));
    } finally {
      setAddressBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={title}
        crumbs={
          tab === "profile"
            ? [
                { href: "/", label: ar ? "الرئيسية" : "Home" },
                { label: title },
              ]
            : [
                { href: "/", label: ar ? "الرئيسية" : "Home" },
                { href: "/account", label: ar ? "حسابي" : "My profile" },
                { label: title },
              ]
        }
        description={
          tab === "orders"
            ? ar
              ? "تابع طلباتك وحالة الدفع والشحن."
              : "Track your orders, payment, and delivery."
            : tab === "wishlist"
              ? ar
                ? "المنتجات التي حفظتها لتعود إليها لاحقاً."
                : "Pieces you saved to come back to later."
              : ar
                ? "حدّث بياناتك وكلمة المرور وعناوين التوصيل."
                : "Update your details, password, and delivery addresses."
        }
      />

      {!hydrated || (token && tab === "profile" && loading) ? (
        <SectionLoader label={ar ? "جارٍ تحميل الحساب" : "Loading account"} />
      ) : !accountsEnabled ? (
        <div className="cart-empty">
          <p>
            {ar
              ? "الحساب غير متاح حالياً."
              : "Account is currently unavailable."}
          </p>
          <Link href="/shop" className="kham-cta cart-continue">
            {ar ? "متابعة التسوق" : "Continue shopping"}
          </Link>
        </div>
      ) : !token ? (
        <div className="cart-empty">
          <p>
            {ar
              ? "سجّل الدخول لعرض حسابك."
              : "Sign in to view your profile."}
          </p>
          <button
            type="button"
            className="kham-cta cart-continue"
            onClick={() => window.dispatchEvent(new Event("kham:open-signin"))}
          >
            {ar ? "دخول" : "Sign in"}
          </button>
        </div>
      ) : tab === "profile" && (error || !customer) ? (
        <p className="account-alert">{error || (ar ? "تعذر تحميل الحساب." : "Could not load your profile.")}</p>
      ) : (
        <AccountShell
          displayName={displayName}
          email={customer?.email || user?.email || ""}
          active={tab}
          ar={Boolean(ar)}
          wishlistEnabled={wishlistEnabled}
          onSignOut={() => {
            void signOut();
          }}
        >
          {tab === "orders" ? (
            orderNumber ? (
              <AccountOrderDetail orderNumber={orderNumber} ar={Boolean(ar)} />
            ) : (
              <AccountOrdersPanel ar={Boolean(ar)} />
            )
          ) : tab === "wishlist" && wishlistEnabled ? (
            <AccountWishlistPanel ar={Boolean(ar)} />
          ) : (
            <>
            <section className="account-panel">
              <h2>{ar ? "البيانات الشخصية" : "Personal details"}</h2>
              <form className="account-form" onSubmit={saveProfile} noValidate>
                <div className="account-form-grid">
                  <label className="account-field">
                    {ar ? "الاسم الأول" : "First name"}
                    <input
                      value={firstName}
                      onChange={(e) => setFirstName(sanitizePersonName(e.target.value))}
                      autoComplete="given-name"
                    />
                    <FieldError message={profileErrors.firstName} />
                  </label>
                  <label className="account-field">
                    {ar ? "اسم العائلة" : "Last name"}
                    <input
                      value={lastName}
                      onChange={(e) => setLastName(sanitizePersonName(e.target.value))}
                      autoComplete="family-name"
                    />
                    <FieldError message={profileErrors.lastName} />
                  </label>
                </div>
                <label className="account-field">
                  {ar ? "البريد الإلكتروني" : "Email"}
                  <input value={customer?.email || ""} disabled />
                </label>
                <p className="account-muted">
                  {ar
                    ? "لا يمكن تغيير البريد الإلكتروني من هذه الصفحة."
                    : "Email cannot be changed from this page."}
                </p>
                <label className="account-field">
                  {ar ? "الهاتف" : "Phone"}
                  <input
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhone(e.target.value))}
                    type="tel"
                    autoComplete="tel"
                  />
                  <FieldError message={profileErrors.phone} />
                </label>
                {profileError ? <p className="account-alert">{profileError}</p> : null}
                {profileMessage ? <p className="account-success">{profileMessage}</p> : null}
                <div className="account-form-actions">
                  <button
                    type="submit"
                    className={profileBusy ? "kham-cta account-save is-processing" : "kham-cta account-save"}
                    disabled={profileBusy}
                  >
                    {profileBusy ? (
                      <ButtonBusy label={processingLabel(ar)} />
                    ) : ar ? (
                      "حفظ البيانات"
                    ) : (
                      "Save details"
                    )}
                  </button>
                </div>
              </form>
            </section>

            <section className="account-panel">
              <h2>{ar ? "كلمة المرور" : "Password"}</h2>
              <form className="account-form" onSubmit={savePassword} noValidate>
                <label className="account-field">
                  {ar ? "كلمة المرور الحالية" : "Current password"}
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <FieldError message={passwordErrors.currentPassword} />
                </label>
                <div className="account-form-grid">
                  <label className="account-field">
                    {ar ? "كلمة المرور الجديدة" : "New password"}
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                    <FieldError message={passwordErrors.password} />
                  </label>
                  <label className="account-field">
                    {ar ? "تأكيد كلمة المرور" : "Confirm password"}
                    <input
                      type="password"
                      value={passwordConfirm}
                      onChange={(e) => setPasswordConfirm(e.target.value)}
                      autoComplete="new-password"
                    />
                    <FieldError message={passwordErrors.passwordConfirm} />
                  </label>
                </div>
                <p className="account-muted">
                  {ar ? "١٢ حرفاً على الأقل." : "At least 12 characters."}
                </p>
                {passwordError ? <p className="account-alert">{passwordError}</p> : null}
                {passwordMessage ? (
                  <p className="account-success">{passwordMessage}</p>
                ) : null}
                <div className="account-form-actions">
                  <button
                    type="submit"
                    className={passwordBusy ? "kham-cta account-save is-processing" : "kham-cta account-save"}
                    disabled={passwordBusy}
                  >
                    {passwordBusy ? (
                      <ButtonBusy label={processingLabel(ar)} />
                    ) : ar ? (
                      "تحديث كلمة المرور"
                    ) : (
                      "Update password"
                    )}
                  </button>
                </div>
              </form>
            </section>

            <section className="account-panel">
              <h2>{ar ? "عناوين التوصيل" : "Delivery addresses"}</h2>
              {addresses.length === 0 && editingId !== "new" ? (
                <p className="account-muted">
                  {ar ? "لا توجد عناوين محفوظة بعد." : "No saved addresses yet."}
                </p>
              ) : (
                <ul className="account-address-list">
                  {addresses.map((address) => (
                    <li
                      key={address.id}
                      className={`account-address${address.is_default ? " is-default" : ""}`}
                    >
                      <div className="account-address-top">
                        <p className="account-address-name">
                          {[address.first_name, address.last_name]
                            .filter(Boolean)
                            .join(" ")}
                        </p>
                        {address.is_default ? (
                          <span className="account-address-badge">
                            {ar ? "افتراضي" : "Default"}
                          </span>
                        ) : null}
                      </div>
                      <p>
                        {[address.line1, address.line2, address.city, address.state]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      <p>
                        {[address.postal_code, address.country_code, address.phone]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <div className="account-address-actions">
                        <button
                          type="button"
                          onClick={() => startEditAddress(address)}
                        >
                          {ar ? "تعديل" : "Edit"}
                        </button>
                        {!address.is_default ? (
                          <button
                            type="button"
                            onClick={() => void makeDefault(address)}
                            disabled={addressBusy}
                          >
                            {ar ? "تعيين كافتراضي" : "Set as default"}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void removeAddress(address.id)}
                          disabled={addressBusy}
                        >
                          {ar ? "حذف" : "Remove"}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {editingId != null ? (
                <form className="account-form" onSubmit={saveAddress} noValidate>
                  <div className="account-form-grid">
                    <label className="account-field">
                      {ar ? "الاسم الأول" : "First name"}
                      <input
                        value={draft.first_name}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            first_name: sanitizePersonName(e.target.value),
                          }))
                        }
                      />
                      <FieldError message={addressErrors.first_name} />
                    </label>
                    <label className="account-field">
                      {ar ? "اسم العائلة" : "Last name"}
                      <input
                        value={draft.last_name}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            last_name: sanitizePersonName(e.target.value),
                          }))
                        }
                      />
                    </label>
                  </div>
                  <label className="account-field">
                    {ar ? "الهاتف" : "Phone"}
                    <input
                      value={draft.phone}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          phone: sanitizePhone(e.target.value),
                        }))
                      }
                      type="tel"
                    />
                  </label>
                  <label className="account-field">
                    {ar ? "العنوان" : "Address"}
                    <input
                      value={draft.line1}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, line1: e.target.value }))
                      }
                    />
                    <FieldError message={addressErrors.line1} />
                  </label>
                  <label className="account-field">
                    {ar ? "تفاصيل إضافية" : "Apartment, suite"}
                    <input
                      value={draft.line2}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, line2: e.target.value }))
                      }
                    />
                  </label>
                  <div className="account-form-grid">
                    <label className="account-field">
                      {ar ? "المدينة" : "City"}
                      <input
                        value={draft.city}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, city: e.target.value }))
                        }
                      />
                      <FieldError message={addressErrors.city} />
                    </label>
                    <label className="account-field">
                      {ar ? "المنطقة" : "State"}
                      <input
                        value={draft.state}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, state: e.target.value }))
                        }
                      />
                    </label>
                  </div>
                  <div className="account-form-grid">
                    <label className="account-field">
                      {ar ? "الرمز البريدي" : "Postal code"}
                      <input
                        value={draft.postal_code}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, postal_code: e.target.value }))
                        }
                      />
                    </label>
                    <label className="account-field">
                      {ar ? "الدولة" : "Country"}
                      <select
                        value={draft.country_code}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, country_code: e.target.value }))
                        }
                      >
                        <option value="EG">{ar ? "مصر" : "Egypt"}</option>
                        <option value="AE">{ar ? "الإمارات" : "United Arab Emirates"}</option>
                        <option value="SA">{ar ? "السعودية" : "Saudi Arabia"}</option>
                      </select>
                      <FieldError message={addressErrors.country_code} />
                    </label>
                  </div>
                  <label className="account-check">
                    <input
                      type="checkbox"
                      checked={draft.is_default}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, is_default: e.target.checked }))
                      }
                    />
                    {ar ? "استخدام كعنوان افتراضي" : "Use as default address"}
                  </label>
                  {addressError ? <p className="account-alert">{addressError}</p> : null}
                  <div className="account-form-actions">
                    <button
                      type="submit"
                      className={addressBusy ? "kham-cta account-save is-processing" : "kham-cta account-save"}
                      disabled={addressBusy}
                    >
                      {addressBusy ? (
                        <ButtonBusy label={processingLabel(ar)} />
                      ) : ar ? (
                        "حفظ العنوان"
                      ) : (
                        "Save address"
                      )}
                    </button>
                    <button
                      type="button"
                      className="account-ghost"
                      onClick={() => setEditingId(null)}
                    >
                      {ar ? "إلغاء" : "Cancel"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="account-form-actions">
                  <button
                    type="button"
                    className="kham-cta account-save"
                    onClick={startCreateAddress}
                  >
                    {ar ? "إضافة عنوان" : "Add address"}
                  </button>
                </div>
              )}
              {addressError && editingId == null ? (
                <p className="account-alert">{addressError}</p>
              ) : null}
            </section>
            </>
          )}
        </AccountShell>
      )}
    </div>
  );
}
