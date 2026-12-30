"use client";

import { Flower2, Globe, Heart, Leaf } from "lucide-react";
import { useHydrated, useShop } from "@/lib/store";

const PILLARS = [
  { icon: Leaf, label: "Clean formulas", labelAr: "تركيبات نظيفة" },
  { icon: Flower2, label: "Ritual-led", labelAr: "طقوس أصيلة" },
  { icon: Globe, label: "Regional & Global", labelAr: "إقليمي وعالمي" },
  { icon: Heart, label: "A More Beautiful You", labelAr: "أنتِ أجمل" },
];

export function HomeNewPillars() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";

  return (
    <section
      className="home-new-pillars border-y border-[#44583D]/10 bg-[#F6F3EE]"
      aria-label={ar ? "قيم خام" : "KHAM values"}
    >
      <div className="home-new-pillars-viewport">
        <div className="home-new-pillars-track">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="home-new-pillars-group"
              aria-hidden={copy === 1}
            >
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={`${copy}-${item.label}`}
                    className="home-new-pillars-item"
                    aria-hidden={copy === 1}
                  >
                    <div className="home-new-pillars-copy">
                      <Icon
                        className="size-5 shrink-0 text-[#44583D]"
                        strokeWidth={1.3}
                      />
                      <p
                        dir={ar ? "rtl" : "ltr"}
                        className="whitespace-nowrap text-[13px] tracking-[0.02em] text-[#44583D] sm:text-[14px]"
                      >
                        {ar ? item.labelAr : item.label}
                      </p>
                    </div>
                    <span className="home-new-pillars-rule" aria-hidden />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
