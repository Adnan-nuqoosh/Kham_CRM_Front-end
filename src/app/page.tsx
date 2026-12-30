"use client";

import { HomeNewCategoryCarousel } from "@/components/home-new/category-carousel";
import { HomeNewFeaturedProducts } from "@/components/home-new/featured-products";
import { HomeNewHero } from "@/components/home-new/hero";
import { HomeNewParallaxStory } from "@/components/home-new/parallax-story";
import { HomeNewPillars } from "@/components/home-new/pillars";
import { HomeNewPromoTrio } from "@/components/home-new/promo-trio";
import { HomeNewRoutineTabs } from "@/components/home-new/routine-tabs";
import { useHydrated, useShop } from "@/lib/store";

export default function Home() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();

  return (
    <div
      className="bg-white text-[#44583D]"
      style={{
        fontFamily:
          hydrated && locale === "ar"
            ? '"Noto Sans Arabic", sans-serif'
            : '"Open Sans", sans-serif',
      }}
    >
      <HomeNewHero />
      <HomeNewPillars />
      <HomeNewCategoryCarousel />
      <HomeNewFeaturedProducts />
      <HomeNewPromoTrio />
      <HomeNewParallaxStory />
      <HomeNewRoutineTabs />
    </div>
  );
}
