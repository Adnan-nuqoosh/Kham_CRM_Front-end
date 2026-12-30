"use client";

import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  Play,
  ShoppingBag,
  User,
  UserCog,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { friendlyApiError, storeApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import { customerToUser, useShop } from "@/lib/store";
import { ButtonBusy, processingLabel } from "@/components/section-loaders";
import {
  hasErrors,
  isEmail,
  sanitizeEmail,
  sanitizePersonName,
  sanitizePhone,
  validateLogin,
  validateRegister,
  type FieldErrors,
} from "@/lib/validation";
import { FieldError } from "@/components/field-error";

export function SignInModal() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const user = useShop((s) => s.user);
  const setSession = useShop((s) => s.setSession);
  const syncWishlistFromApi = useShop((s) => s.syncWishlistFromApi);
  const signOut = useShop((s) => s.signOut);
  const locale = useShop((s) => s.locale);
  const accountsEnabled = useShop((s) => s.customerAccountsEnabled);
  const copy = t(locale);
  const ar = locale === "ar";

  useEffect(() => {
    const on = () => {
      if (!useShop.getState().customerAccountsEnabled) return;
      setOpen(true);
      setMode("login");
      setError(null);
      setNotice(null);
      setFieldErrors({});
      setShowPassword(false);
      setShowConfirm(false);
    };
    window.addEventListener("kham:open-signin", on);
    return () => window.removeEventListener("kham:open-signin", on);
  }, []);

  if (!open || !accountsEnabled) return null;

  function clearField(key: string) {
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function switchMode(next: "login" | "register" | "forgot") {
    setMode(next);
    setError(null);
    setNotice(null);
    setFieldErrors({});
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "forgot") {
      const nextErrors: FieldErrors = {};
      if (!email.trim()) nextErrors.email = ar ? "البريد الإلكتروني مطلوب." : "Email is required.";
      else if (!isEmail(email)) {
        nextErrors.email = ar
          ? "أدخل بريداً إلكترونياً صالحاً."
          : "Enter a valid email address.";
      }
      setFieldErrors(nextErrors);
      if (hasErrors(nextErrors)) return;
      setBusy(true);
      try {
        await storeApi.forgotPassword({ email: email.trim() });
        setNotice(
          ar
            ? "إذا كان هذا البريد مسجلاً، سيتم إرسال رابط إعادة التعيين."
            : "If this email is registered, a password reset link will be sent.",
        );
      } catch (err) {
        setError(
          friendlyApiError(
            err,
            ar
              ? "تعذر إرسال رابط إعادة التعيين."
              : "Could not send a reset link.",
          ),
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    const nextErrors =
      mode === "login"
        ? validateLogin({ email, password })
        : validateRegister({
            firstName,
            lastName,
            phone,
            email,
            password,
            passwordConfirm,
          });
    setFieldErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setError(
        ar ? "يرجى تصحيح الحقول المحددة." : "Please fix the highlighted fields.",
      );
      return;
    }

    setBusy(true);
    try {
      const res =
        mode === "login"
          ? await storeApi.login({ email: email.trim(), password })
          : await storeApi.register({
              first_name: firstName.trim(),
              last_name: lastName.trim() || null,
              email: email.trim(),
              phone: phone.trim(),
              password,
              password_confirmation: passwordConfirm,
            });
      const session = res.data;
      setSession(customerToUser(session.customer), session.token);
      await syncWishlistFromApi({ mergeLocal: true });
      setOpen(false);
      setPassword("");
      setPasswordConfirm("");
      setFieldErrors({});
    } catch (err) {
      setError(
        friendlyApiError(
          err,
          mode === "login"
            ? "Could not sign in. Check your email and password."
            : "Could not create your account. Please check the form.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.account}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="auth-modal">
        <div className="auth-modal-head">
          <h2>{copy.account}</h2>
          <button
            type="button"
            className="auth-modal-close"
            onClick={() => setOpen(false)}
            aria-label={ar ? "إغلاق" : "Close"}
          >
            <X className="size-5" strokeWidth={1.4} />
          </button>
        </div>
        <div className="auth-modal-body scrollbar-theme">
          {user ? (
            <div className="auth-signed">
              <div className="auth-signed-identity">
                <div className="auth-signed-avatar" aria-hidden>
                  {signedInInitials(user.name || user.email)}
                </div>
                <div className="min-w-0">
                  <p className="auth-signed-kicker">
                    {ar ? "مسجّل الدخول كـ" : "Signed in as"}
                  </p>
                  <p className="auth-signed-name">{user.name}</p>
                  <p className="auth-signed-email">{user.email}</p>
                </div>
              </div>
              <nav className="auth-signed-nav" aria-label={copy.account}>
                <Link href="/account?tab=orders" onClick={() => setOpen(false)}>
                  <ShoppingBag className="size-5" strokeWidth={1.5} />
                  <span>{ar ? "طلباتي" : "My Orders"}</span>
                  {ar ? (
                    <ChevronLeft className="auth-signed-chevron" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="auth-signed-chevron" strokeWidth={1.5} />
                  )}
                </Link>
                <Link href="/account" onClick={() => setOpen(false)}>
                  <UserCog className="size-5" strokeWidth={1.5} />
                  <span>{ar ? "إعدادات الحساب" : "Account Settings"}</span>
                  {ar ? (
                    <ChevronLeft className="auth-signed-chevron" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="auth-signed-chevron" strokeWidth={1.5} />
                  )}
                </Link>
              </nav>
              <button
                type="button"
                className="auth-signed-out"
                onClick={() => {
                  void signOut();
                  setOpen(false);
                }}
              >
                <LogOut className="size-4" strokeWidth={1.7} />
                {ar ? "خروج" : "Sign out"}
              </button>
            </div>
          ) : (
            <form className="auth-form" onSubmit={onSubmit} noValidate>
              {mode !== "forgot" ? (
                <div className="auth-tabs" role="tablist" aria-label={copy.account}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "login"}
                    className={`auth-tab${mode === "login" ? " is-active" : ""}`}
                    onClick={() => switchMode("login")}
                  >
                    {ar ? "دخول" : "Sign In"}
                  </button>
                  <span className="auth-tab-sep" aria-hidden>
                    /
                  </span>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "register"}
                    className={`auth-tab${mode === "register" ? " is-active" : ""}`}
                    onClick={() => switchMode("register")}
                  >
                    {ar ? "تسجيل" : "Register"}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="auth-back"
                  onClick={() => switchMode("login")}
                >
                  {ar ? "العودة لتسجيل الدخول" : "Back to sign in"}
                </button>
              )}

              {mode === "forgot" ? (
                <p className="text-sm leading-relaxed text-[#2A3128]/75">
                  {ar
                    ? "أدخل بريدك الإلكتروني وسنرسل رابط إعادة تعيين كلمة المرور."
                    : "Enter your email address and we will send a password reset link."}
                </p>
              ) : null}

              {mode === "register" ? (
                <>
                  <AuthField
                    label={ar ? "الاسم الأول" : "First name"}
                    error={fieldErrors.firstName}
                    icon={<User className="size-4" strokeWidth={1.6} />}
                  >
                    <input
                      value={firstName}
                      onChange={(e) => {
                        setFirstName(sanitizePersonName(e.target.value));
                        clearField("firstName");
                      }}
                      autoComplete="given-name"
                      placeholder={ar ? "الاسم الأول" : "Enter your first name"}
                      aria-invalid={Boolean(fieldErrors.firstName)}
                      className={`auth-input${fieldErrors.firstName ? " is-invalid" : ""}`}
                    />
                  </AuthField>
                  <AuthField
                    label={ar ? "اسم العائلة" : "Last name"}
                    error={fieldErrors.lastName}
                    icon={<User className="size-4" strokeWidth={1.6} />}
                  >
                    <input
                      value={lastName}
                      onChange={(e) => {
                        setLastName(sanitizePersonName(e.target.value));
                        clearField("lastName");
                      }}
                      autoComplete="family-name"
                      placeholder={ar ? "اسم العائلة" : "Enter your last name"}
                      aria-invalid={Boolean(fieldErrors.lastName)}
                      className={`auth-input${fieldErrors.lastName ? " is-invalid" : ""}`}
                    />
                  </AuthField>
                  <AuthField
                    label={ar ? "الهاتف" : "Phone"}
                    error={fieldErrors.phone}
                    icon={<Phone className="size-4" strokeWidth={1.6} />}
                  >
                    <input
                      value={phone}
                      onChange={(e) => {
                        setPhone(sanitizePhone(e.target.value));
                        clearField("phone");
                      }}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+20 100 000 0000"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      className={`auth-input${fieldErrors.phone ? " is-invalid" : ""}`}
                    />
                  </AuthField>
                </>
              ) : null}

              <AuthField
                label={ar ? "البريد الإلكتروني" : "Email address"}
                error={fieldErrors.email}
                icon={<Mail className="size-4" strokeWidth={1.6} />}
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(sanitizeEmail(e.target.value));
                    clearField("email");
                  }}
                  autoComplete="email"
                  placeholder={
                    ar ? "أدخل بريدك الإلكتروني" : "Enter your email address"
                  }
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={`auth-input${fieldErrors.email ? " is-invalid" : ""}`}
                />
              </AuthField>

              {mode !== "forgot" ? (
                <AuthField
                  label={ar ? "كلمة المرور" : "Password"}
                  error={fieldErrors.password}
                  icon={<KeyRound className="size-4" strokeWidth={1.6} />}
                >
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearField("password");
                    }}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    placeholder={ar ? "أدخل كلمة المرور" : "Enter your password"}
                    aria-invalid={Boolean(fieldErrors.password)}
                    className={`auth-input has-toggle${fieldErrors.password ? " is-invalid" : ""}`}
                  />
                  <button
                    type="button"
                    className="auth-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="size-4" strokeWidth={1.6} />
                    )}
                    {showPassword ? (ar ? "إخفاء" : "Hide") : ar ? "إظهار" : "Show"}
                  </button>
                </AuthField>
              ) : null}

              {mode === "register" ? (
                <>
                  <p className="auth-hint">
                    {ar ? "١٢ حرفاً على الأقل." : "At least 12 characters."}
                  </p>
                  <AuthField
                    label={ar ? "تأكيد كلمة المرور" : "Confirm password"}
                    error={fieldErrors.passwordConfirm}
                    icon={<KeyRound className="size-4" strokeWidth={1.6} />}
                  >
                    <input
                      type={showConfirm ? "text" : "password"}
                      value={passwordConfirm}
                      onChange={(e) => {
                        setPasswordConfirm(e.target.value);
                        clearField("passwordConfirm");
                      }}
                      autoComplete="new-password"
                      placeholder={
                        ar ? "أعد إدخال كلمة المرور" : "Re-enter your password"
                      }
                      aria-invalid={Boolean(fieldErrors.passwordConfirm)}
                      className={`auth-input has-toggle${fieldErrors.passwordConfirm ? " is-invalid" : ""}`}
                    />
                    <button
                      type="button"
                      className="auth-toggle"
                      onClick={() => setShowConfirm((v) => !v)}
                    >
                      {showConfirm ? (
                        <EyeOff className="size-4" strokeWidth={1.6} />
                      ) : (
                        <Eye className="size-4" strokeWidth={1.6} />
                      )}
                      {showConfirm ? (ar ? "إخفاء" : "Hide") : ar ? "إظهار" : "Show"}
                    </button>
                  </AuthField>
                </>
              ) : null}

              {mode === "login" ? (
                <div className="auth-forgot">
                  <button type="button" onClick={() => switchMode("forgot")}>
                    {ar ? "نسيت كلمة المرور؟" : "Forgot password?"}
                  </button>
                </div>
              ) : null}

              {error ? <p className="auth-error">{error}</p> : null}
              {notice ? <p className="auth-notice">{notice}</p> : null}

              <button
                type="submit"
                className={busy ? "kham-cta auth-submit is-processing" : "kham-cta auth-submit"}
                disabled={busy}
              >
                {busy ? (
                  <ButtonBusy label={processingLabel(ar)} />
                ) : mode === "login" ? (
                  ar ? "دخول" : "Sign in"
                ) : mode === "register" ? (
                  ar ? "إنشاء حساب" : "Create account"
                ) : ar ? (
                  "إرسال الرابط"
                ) : (
                  "Send reset link"
                )}
                {!busy ? <ArrowRight className="size-4" strokeWidth={1.8} /> : null}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function signedInInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
  return (letters || "K").toUpperCase();
}

function AuthField({
  label,
  error,
  icon,
  children,
}: {
  label: string;
  error?: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="auth-field">
      {label}
      <span className="auth-input-wrap">
        <span className="auth-input-icon">{icon}</span>
        {children}
      </span>
      <FieldError message={error} />
    </label>
  );
}

export function StoryModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("kham:open-story", on);
    return () => window.removeEventListener("kham:open-story", on);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-olive">
        <button
          type="button"
          className="absolute end-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-cream/90 text-ink"
          onClick={() => setOpen(false)}
        >
          <X className="size-5" />
        </button>
        <div className="aspect-video grid place-items-center bg-olive-soft/40 text-cream">
          <div className="flex flex-col items-center gap-3 px-6 text-center">
            <Play className="size-10" strokeWidth={1.2} />
            <p className="font-display text-2xl">Our story film</p>
            <p className="max-w-sm text-sm text-cream/70">
              Coming soon — a short film from the hammam and the house atelier.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
