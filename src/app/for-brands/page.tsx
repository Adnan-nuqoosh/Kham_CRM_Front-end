"use client";

import { useState } from "react";
import { friendlyApiError, storeApi, type PartnerApplicationInput } from "@/lib/api";
import {
  hasErrors,
  inputClass,
  sanitizeEmail,
  sanitizePersonName,
  sanitizePhone,
  toHttpsUrl,
  validatePartner,
  type FieldErrors,
} from "@/lib/validation";
import { FieldError } from "@/components/field-error";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { ButtonBusy, processingLabel } from "@/components/section-loaders";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { t } from "@/lib/i18n";
import { useShop } from "@/lib/store";

const PARTNER_TYPES: PartnerApplicationInput["partner_type"][] = [
  "retailer",
  "distributor",
  "influencer",
  "corporate",
  "other",
];

const fieldInput =
  "mt-2 h-11 w-full rounded-full border border-[#d7c1aa] bg-transparent px-4 text-sm text-ink outline-none transition-colors focus:border-[#44583d]";

const PARTNER_LABELS: Record<
  PartnerApplicationInput["partner_type"],
  { en: string; ar: string }
> = {
  retailer: { en: "Retailer", ar: "تاجر تجزئة" },
  distributor: { en: "Distributor", ar: "موزّع" },
  influencer: { en: "Influencer", ar: "مؤثر" },
  corporate: { en: "Corporate", ar: "شركة" },
  other: { en: "Other", ar: "أخرى" },
};

export default function ForBrandsPage() {
  const locale = useShop((s) => s.locale);
  const copy = t(locale);
  const ar = locale === "ar";
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [contactName, setContactName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [partnerType, setPartnerType] =
    useState<PartnerApplicationInput["partner_type"]>("retailer");
  const [message, setMessage] = useState("");

  function clearField(key: string) {
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={copy.forBrands}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: copy.forBrands },
        ]}
        description={
          ar
            ? "أرسلوا تفاصيل علامتكم إلى خام القاهرة. نراجع طلبات الشراكة ونرد عليكم."
            : "Share your brand details with KHAM Cairo. We review partnership enquiries and will reply."
        }
        image="/images/hero.jpg"
      />

      <div className="for-brands-layout">
        <aside className="for-brands-intro">
          <p className="for-brands-kicker">
            {ar ? "شراكات الدار" : "House partnerships"}
          </p>
          <h2>
            {ar ? "شراكة مع خام القاهرة." : "Partner with KHAM Cairo."}
          </h2>
          <p>
            {ar
              ? "إن رغبتم في استكشاف شراكة، أرسلوا تعريفاً قصيراً بعلامتكم. سنراجع الطلب ونتواصل معكم."
              : "If you would like to explore a partnership, send a short introduction to your brand. We will review the enquiry and get in touch."}
          </p>
          <ol className="for-brands-points">
            <li>
              <span>01</span>
              <div>
                <strong>{ar ? "بيانات التواصل" : "Contact details"}</strong>
                <p>
                  {ar
                    ? "شاركوا اسمكم واسم الشركة وأفضل وسيلة للتواصل."
                    : "Share your name, company, and the best way to reach you."}
                </p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>{ar ? "تعريف بالعلامة" : "Brand introduction"}</strong>
                <p>
                  {ar
                    ? "أخبرونا بما تصنعون وأي تفاصيل ترون أنها مفيدة."
                    : "Tell us what you make and any details you would like us to know."}
                </p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>{ar ? "المراجعة" : "Review"}</strong>
                <p>
                  {ar
                    ? "يقرأ الفريق الطلب ويرد عليكم."
                    : "Our team will read the enquiry and reply."}
                </p>
              </div>
            </li>
          </ol>
        </aside>

        <section className="for-brands-panel">
          {sent ? (
            <div className="for-brands-success">
              <p className="for-brands-kicker">
                {ar ? "تم الاستلام" : "Received"}
              </p>
              <h2>{ar ? "وصل طلبكم." : "Enquiry received."}</h2>
              <p>
                {ar
                  ? "شكراً لكتابتك. سنراجع الطلب ونتواصل معكم."
                  : "Thank you for writing. We will review the enquiry and get in touch."}
              </p>
            </div>
          ) : (
            <>
              <div className="for-brands-panel-head">
                <p className="for-brands-kicker">
                  {ar ? "طلب الشراكة" : "Partnership enquiry"}
                </p>
                <h2>{ar ? "اكتب إلينا" : "Write to the house"}</h2>
              </div>
              <form
                className="for-brands-form"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  const nextErrors = validatePartner({
                    contactName,
                    companyName,
                    email,
                    phone,
                    website,
                    message,
                  });
                  setFieldErrors(nextErrors);
                  if (hasErrors(nextErrors)) {
                    setError(
                      ar
                        ? "يرجى تصحيح الحقول المحددة."
                        : "Please fix the highlighted fields.",
                    );
                    return;
                  }
                  setBusy(true);
                  setError(null);
                  void storeApi
                    .applyPartner({
                      contact_name: contactName.trim(),
                      company_name: companyName.trim(),
                      email: email.trim(),
                      phone: phone.trim() || null,
                      website: toHttpsUrl(website),
                      partner_type: partnerType,
                      message: message.trim() || null,
                    })
                    .then(() => setSent(true))
                    .catch((err) =>
                      setError(
                        friendlyApiError(
                          err,
                          ar
                            ? "تعذر إرسال الطلب. حاول مرة أخرى."
                            : "We couldn’t send your application. Please try again.",
                        ),
                      ),
                    )
                    .finally(() => setBusy(false));
                }}
              >
                <div className="for-brands-fields">
                  <Field
                    label={ar ? "اسم جهة الاتصال" : "Contact name"}
                    value={contactName}
                    error={fieldErrors.contactName}
                    autoComplete="name"
                    onChange={(v) => {
                      setContactName(sanitizePersonName(v));
                      clearField("contactName");
                    }}
                  />
                  <Field
                    label={ar ? "العلامة / الشركة" : "Brand / company"}
                    value={companyName}
                    error={fieldErrors.companyName}
                    autoComplete="organization"
                    onChange={(v) => {
                      setCompanyName(v.slice(0, 150));
                      clearField("companyName");
                    }}
                  />
                  <Field
                    label={ar ? "البريد الإلكتروني" : "Email"}
                    type="email"
                    value={email}
                    error={fieldErrors.email}
                    autoComplete="email"
                    onChange={(v) => {
                      setEmail(sanitizeEmail(v));
                      clearField("email");
                    }}
                  />
                  <Field
                    label={ar ? "الهاتف" : "Phone"}
                    type="tel"
                    value={phone}
                    error={fieldErrors.phone}
                    autoComplete="tel"
                    onChange={(v) => {
                      setPhone(sanitizePhone(v));
                      clearField("phone");
                    }}
                  />
                  <Field
                    label={ar ? "الموقع الإلكتروني" : "Website"}
                    value={website}
                    error={fieldErrors.website}
                    autoComplete="url"
                    placeholder="https://yourbrand.com"
                    onChange={(v) => {
                      setWebsite(v.trimStart().slice(0, 500));
                      clearField("website");
                    }}
                  />
                  <label className="for-brands-field">
                    {ar ? "نوع الشريك" : "Partner type"}
                    <Select
                      label={ar ? "نوع الشريك" : "Partner type"}
                      fullWidth
                      className="mt-2"
                      triggerClassName="border-[#d7c1aa] bg-transparent hover:bg-transparent focus:border-[#44583d]"
                      value={partnerType}
                      onChange={(v) =>
                        setPartnerType(
                          v as PartnerApplicationInput["partner_type"],
                        )
                      }
                      options={PARTNER_TYPES.map((type) => ({
                        value: type,
                        label: ar
                          ? PARTNER_LABELS[type].ar
                          : PARTNER_LABELS[type].en,
                      }))}
                    />
                  </label>
                  <label className="for-brands-field is-full">
                    {ar ? "أخبرنا بما تصنع" : "Tell us what you make"}
                    <textarea
                      rows={5}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        clearField("message");
                      }}
                      aria-invalid={Boolean(fieldErrors.message)}
                      className={inputClass(
                        Boolean(fieldErrors.message),
                        "mt-2 w-full rounded-[22px] border border-[#d7c1aa] bg-transparent px-4 py-3 text-sm text-ink outline-none transition-colors focus:border-[#44583d]",
                      )}
                    />
                    <FieldError message={fieldErrors.message} />
                  </label>
                </div>
                {error ? (
                  <p className="for-brands-error">{error}</p>
                ) : null}
                <Button
                  type="submit"
                  className={busy ? "is-processing" : undefined}
                  disabled={busy}
                >
                  {busy ? (
                    <ButtonBusy label={processingLabel(ar)} />
                  ) : ar ? (
                    "أرسل الطلب"
                  ) : (
                    "Send enquiry"
                  )}
                </Button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Field({
  label,
  type = "text",
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  return (
    <label className="for-brands-field">
      {label}
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={inputClass(Boolean(error), fieldInput)}
      />
      <FieldError message={error} />
    </label>
  );
}
