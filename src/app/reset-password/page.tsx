"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { FieldError } from "@/components/field-error";
import {
  ButtonBusy,
  processingLabel,
  SectionLoader,
} from "@/components/section-loaders";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { friendlyApiError, storeApi } from "@/lib/api";
import { useHydrated, useShop } from "@/lib/store";
import {
  hasErrors,
  sanitizeEmail,
  validatePasswordReset,
  type FieldErrors,
} from "@/lib/validation";

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1600px] px-[15px] py-10">
          <SectionLoader label="Loading password reset" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useShop((s) => s.locale);
  const signOut = useShop((s) => s.signOut);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";

  const [resetToken, setResetToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = (searchParams.get("token") ?? "").trim();
    const nextEmail = sanitizeEmail(searchParams.get("email") ?? "");
    if (token) setResetToken(token);
    if (nextEmail) setEmail(nextEmail);
    setReady(true);
    if (token || nextEmail) {
      router.replace("/reset-password");
    }
  }, [router, searchParams]);

  const linkReady = Boolean(resetToken && email);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const nextErrors = validatePasswordReset({
      email,
      password,
      passwordConfirm,
    });
    setFieldErrors(nextErrors);
    if (hasErrors(nextErrors) || !resetToken) return;

    setBusy(true);
    try {
      await storeApi.resetPassword({
        email: email.trim(),
        token: resetToken,
        password,
        password_confirmation: passwordConfirm,
      });
      setPassword("");
      setPasswordConfirm("");
      setResetToken("");
      await signOut();
      setDone(true);
    } catch (err) {
      setError(
        friendlyApiError(
          err,
          ar
            ? "تعذر إعادة تعيين كلمة المرور."
            : "Could not reset your password.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const title = ar ? "إعادة تعيين كلمة المرور" : "Reset password";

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
        {!ready ? (
          <SectionLoader label={ar ? "جارٍ التحميل" : "Loading"} />
        ) : done ? (
          <>
            <h2>{ar ? "تم التحديث" : "Password updated"}</h2>
            <p className="account-muted">
              {ar
                ? "تم تعيين كلمة المرور الجديدة. سجّلي الدخول للمتابعة."
                : "Your new password is set. Sign in to continue."}
            </p>
            <div className="account-form-actions mt-6">
              <button
                type="button"
                className="kham-cta account-save"
                onClick={() =>
                  window.dispatchEvent(new Event("kham:open-signin"))
                }
              >
                {ar ? "تسجيل الدخول" : "Sign in"}
              </button>
              <Link href="/" className="account-ghost">
                {ar ? "العودة إلى الدار" : "Back to the house"}
              </Link>
            </div>
          </>
        ) : !linkReady ? (
          <>
            <h2>{ar ? "الرابط غير صالح" : "Reset link missing"}</h2>
            <p className="account-muted">
              {ar
                ? "افتحي رابط إعادة التعيين من رسالة البريد، أو اطلبي رابطاً جديداً من تسجيل الدخول."
                : "Open the reset link from your email, or request a new one from sign in."}
            </p>
            <div className="account-form-actions mt-6">
              <button
                type="button"
                className="kham-cta account-save"
                onClick={() =>
                  window.dispatchEvent(new Event("kham:open-signin"))
                }
              >
                {ar ? "تسجيل الدخول" : "Sign in"}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>{ar ? "كلمة مرور جديدة" : "Choose a new password"}</h2>
            <p className="account-muted">
              {ar
                ? "١٢ حرفاً على الأقل. بعد الحفظ ستحتاجين إلى تسجيل الدخول من جديد."
                : "At least 12 characters. After saving you will need to sign in again."}
            </p>
            <form className="account-form" onSubmit={onSubmit} noValidate>
              <label className="account-field">
                {ar ? "البريد الإلكتروني" : "Email"}
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(sanitizeEmail(e.target.value));
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.email;
                      return next;
                    });
                  }}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                />
                <FieldError message={fieldErrors.email} />
              </label>
              <label className="account-field">
                {ar ? "كلمة المرور الجديدة" : "New password"}
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.password;
                      return next;
                    });
                  }}
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.password)}
                />
                <FieldError message={fieldErrors.password} />
              </label>
              <label className="account-field">
                {ar ? "تأكيد كلمة المرور" : "Confirm password"}
                <input
                  type="password"
                  value={passwordConfirm}
                  onChange={(e) => {
                    setPasswordConfirm(e.target.value);
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.passwordConfirm;
                      return next;
                    });
                  }}
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.passwordConfirm)}
                />
                <FieldError message={fieldErrors.passwordConfirm} />
              </label>
              {error ? <p className="account-alert">{error}</p> : null}
              <div className="account-form-actions">
                <button
                  type="submit"
                  className={
                    busy
                      ? "kham-cta account-save is-processing"
                      : "kham-cta account-save"
                  }
                  disabled={busy}
                >
                  {busy ? (
                    <ButtonBusy label={processingLabel(Boolean(ar))} />
                  ) : ar ? (
                    "حفظ كلمة المرور"
                  ) : (
                    "Save password"
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
