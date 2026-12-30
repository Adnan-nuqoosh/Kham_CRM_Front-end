"use client";

import Link from "next/link";
import {
  homepageParallaxBody,
  homepageSection,
  splitCmsParagraphs,
  useHomepageCms,
} from "@/lib/homepage-cms";
import { mediaUrl } from "@/lib/api";
import { useHydrated, useShop } from "@/lib/store";

const FALLBACK = {
  kicker: "The house",
  kickerAr: "الدار",
  title: "Always authentic. Always curated.",
  titleAr: "أصيلة دائماً. منتقاة دائماً.",
  body: "KHAM Cairo is a marketplace, not a factory. We exist so that a bottle pressed in the Souss, a hydrosol distilled in Fayoum, an attar composed in Dubai can share a single shelf — and a single standard.",
  bodyAr:
    "خام القاهرة سوق وليست مصنعاً. وُجدنا كي تتشارك قارورة عُصرت في سوس، وماء مقطر في الفيوم، وعطر رُكّب في دبي، رفاً واحداً ومعياراً واحداً.",
  subtitle: "The name means raw.",
  subtitleAr: "خام تعني الخام",
  note: "We look for formulas that have not been talked into something they are not. The ritual is older than any of us.",
  noteAr: "نبحث عن تركيبات لم تُقنع بأن تكون شيئاً آخر. الطقس أقدم منا جميعاً.",
  image: "/images/paralex-section-image.jpeg",
};

export function HomeNewParallaxStory() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { sections } = useHomepageCms();
  const section = homepageSection(sections, "parallax");
  const body = homepageParallaxBody(section, ar);
  const paragraphs = splitCmsParagraphs(body);
  const extraLines = (paragraphs[1] || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const cmsKicker = ar
    ? section?.subtitle_ar || section?.subtitle
    : section?.subtitle_en || section?.subtitle;
  const kicker = cmsKicker?.trim() || (ar ? FALLBACK.kickerAr : FALLBACK.kicker);
  const title = section
    ? (ar ? section.title_ar || section.title : section.title_en || section.title)
    : ar
      ? FALLBACK.titleAr
      : FALLBACK.title;
  const copy = paragraphs[0] || (ar ? FALLBACK.bodyAr : FALLBACK.body);
  const subtitle =
    extraLines[0] ||
    (section ? "" : ar ? FALLBACK.subtitleAr : FALLBACK.subtitle);
  const note =
    extraLines.slice(1).join(" ") ||
    (section ? "" : ar ? FALLBACK.noteAr : FALLBACK.note);
  const image = (mediaUrl(section?.image_url) || FALLBACK.image).replace(
    /"/g,
    "%22",
  );

  return (
    <section className="home-new-parallax" aria-labelledby="home-new-parallax-heading">
      <div
        className="home-new-parallax-bg"
        style={{ backgroundImage: `url("${image}")` }}
        aria-hidden
      />
      <div className="home-new-parallax-inner">
        <div className="home-new-parallax-copy">
          <Link href="/" className="home-new-parallax-logo" aria-label="KHAM Cairo home">
            <img src="/brand/kham-cairo-green.png" alt="KHAM Cairo" />
          </Link>
          {kicker ? (
            <p className="home-new-parallax-kicker">{kicker}</p>
          ) : null}
          <h2
            id="home-new-parallax-heading"
            className="home-new-parallax-title"
            style={{ fontFamily: '"Liberation Serif", serif' }}
          >
            {title}
          </h2>
          <p className="home-new-parallax-body">{copy}</p>
          {subtitle ? (
            <h3
              className="home-new-parallax-subtitle"
              style={{ fontFamily: '"Liberation Serif", serif' }}
            >
              {subtitle}
            </h3>
          ) : null}
          {note ? <p className="home-new-parallax-note">{note}</p> : null}
        </div>
      </div>
    </section>
  );
}
