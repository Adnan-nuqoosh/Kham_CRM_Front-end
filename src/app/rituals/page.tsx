"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCatalog } from "@/lib/catalog-data";
import { useShop } from "@/lib/store";
import { SectionLoader } from "@/components/section-loaders";
import { ShopHeroBanner } from "@/components/shop-hero-banner";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import type { UiRitual } from "@/lib/api";

function ritualIndex(index: number) {
  return String(index + 1).padStart(2, "0");
}

function ritualListingBlurb(description: string) {
  const text = description.replace(/\r/g, "").trim();
  if (!text) return "";

  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const numbered = lines.some((line) => /^\d{1,2}$/.test(line));
  if (numbered) {
    const instruction = lines.find(
      (line, index) =>
        index > 0 && !/^\d{1,2}$/.test(line) && line.length > 28,
    );
    if (instruction) return instruction;
  }

  return (text.split(/\n\s*\n/)[0] || text).replace(/\s+/g, " ").trim();
}

function ritualName(ritual: UiRitual, ar: boolean) {
  return ar ? ritual.nameAr : ritual.name;
}

function ritualBlurb(ritual: UiRitual, ar: boolean) {
  return ritualListingBlurb(ar ? ritual.descriptionAr : ritual.description);
}

export default function RitualsPage() {
  const locale = useShop((s) => s.locale);
  const copy = t(locale);
  const ar = locale === "ar";
  const { rituals, ritualsReady } = useCatalog();
  const [featured, ...rest] = rituals;

  return (
    <div className="mx-auto max-w-[1600px] px-[15px] py-10">
      <ShopHeroBanner
        title={copy.rituals}
        crumbs={[
          { href: "/", label: ar ? "الرئيسية" : "Home" },
          { label: copy.rituals },
        ]}
        description={
          ar
            ? "صباحات الحمّام، زيوت المساء، وانضباط العناية الهادئ."
            : "Hammam mornings, evening oils, and the quiet discipline of care."
        }
        image="/images/hammam.jpg"
      />

      {!ritualsReady ? (
        <SectionLoader
          label={ar ? "جارٍ تحميل الطقوس" : "Loading rituals"}
        />
      ) : rituals.length === 0 ? (
        <p className="mt-10 text-sm text-muted">
          {ar
            ? "لا توجد طقوس بعد. أضفها من لوحة المتجر."
            : "No rituals in the API yet. Add them via store CMS."}
        </p>
      ) : (
        <>
          <div className="rituals-toolbar">
            <p>
              {ar
                ? `${rituals.length} طقوس`
                : `${rituals.length} ${rituals.length === 1 ? "ritual" : "rituals"}`}
            </p>
            <Link href="/ritual" className="shrink-0">
              <Button>{ar ? "ابنِ طقسك" : "Build Your Ritual"}</Button>
            </Link>
          </div>

          {featured ? (
            <Link
              href={`/rituals/${featured.slug}`}
              className="ritual-feature group"
            >
              <div className="ritual-feature-media">
                <img src={featured.image} alt="" />
                <span className="ritual-index">{ritualIndex(0)}</span>
              </div>
              <div className="ritual-feature-copy">
                <p className="ritual-kicker">
                  {ar ? "طقس الدار" : "House ritual"}
                </p>
                <h2>{ritualName(featured, ar)}</h2>
                <p className="ritual-blurb">{ritualBlurb(featured, ar)}</p>
                <span className="ritual-read">
                  {ar ? "اقرأ الطقس" : "Read the ritual"}
                  <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={1.7} />
                </span>
              </div>
            </Link>
          ) : null}

          {rest.length > 0 ? (
            <div className="rituals-grid">
              {rest.map((ritual, index) => (
                <Link
                  key={ritual.slug}
                  href={`/rituals/${ritual.slug}`}
                  className="ritual-card group"
                >
                  <div className="ritual-card-media">
                    <img src={ritual.image} alt="" />
                    <span className="ritual-index">{ritualIndex(index + 1)}</span>
                  </div>
                  <div className="ritual-card-copy">
                    <h2>{ritualName(ritual, ar)}</h2>
                    <p className="ritual-blurb">{ritualBlurb(ritual, ar)}</p>
                    <span className="ritual-read">
                      {ar ? "اقرأ الطقس" : "Read the ritual"}
                      <ArrowRight
                        className="size-3.5 rtl:rotate-180"
                        strokeWidth={1.7}
                      />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
