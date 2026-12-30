"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useCatalog } from "@/lib/catalog-data";
import { useHydrated, useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

const MARQUEE_MS = 36000;
const DRAG_THRESHOLD = 6;

const CARD_TONES = [
  { background: "linear-gradient(145deg, #44583d 0%, #5d7354 100%)", light: true },
  { background: "linear-gradient(145deg, #d7c1aa 0%, #c4a888 100%)", light: false },
  { background: "linear-gradient(160deg, #3a4c34 0%, #44583d 48%, #6a7d60 100%)", light: true },
  { background: "linear-gradient(150deg, #f4ece2 0%, #d7c1aa 100%)", light: false },
];

function toneFor(brandIndex: number, total: number) {
  const lastOnOddLoop = total % 2 === 1 && brandIndex === total - 1;
  const dark = lastOnOddLoop ? false : brandIndex % 2 === 0;
  if (dark) return CARD_TONES[brandIndex % 4 === 0 ? 0 : 2];
  return CARD_TONES[brandIndex % 4 === 1 ? 1 : 3];
}

function visibleCount(width: number) {
  if (width < 640) return 2.5;
  if (width < 1024) return 4.5;
  return 6.5;
}

function readTranslateX(track: HTMLElement) {
  const transform = getComputedStyle(track).transform;
  if (!transform || transform === "none") return 0;
  return new DOMMatrix(transform).m41;
}

export function HomeNewFeaturedBrands() {
  const locale = useShop((s) => s.locale);
  const hydrated = useHydrated();
  const ar = hydrated && locale === "ar";
  const { brands, loading } = useCatalog();
  const [visible, setVisible] = useState(6.5);
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardWidthRef = useRef(0);
  const loopWidthRef = useRef(0);
  const draggedRef = useRef(false);
  const draggingRef = useRef(false);
  const dragStartX = useRef(0);
  const dragStartOffset = useRef(0);
  const holdRef = useRef(false);
  const nudgeTimer = useRef(0);
  const nudgingRef = useRef(false);

  const loop = brands.length > 1;
  const slides = useMemo(
    () => (loop ? [...brands, ...brands] : brands),
    [brands, loop],
  );

  function wrapOffset(value: number) {
    const loopWidth = loopWidthRef.current;
    if (!loopWidth) return value;
    let next = value;
    while (next <= -loopWidth) next += loopWidth;
    while (next > 0) next -= loopWidth;
    return next;
  }

  function setManualOffset(value: number) {
    const track = trackRef.current;
    if (!track) return;
    track.classList.remove("is-nudging");
    track.style.animation = "none";
    track.style.transition = "none";
    track.style.transform = `translate3d(${wrapOffset(value)}px, 0, 0)`;
  }

  function clearNudge() {
    if (nudgeTimer.current) {
      window.clearTimeout(nudgeTimer.current);
      nudgeTimer.current = 0;
    }
    nudgingRef.current = false;
    trackRef.current?.classList.remove("is-nudging");
  }

  function isHovering() {
    return Boolean(
      trackRef.current?.closest(".home-new-brands")?.matches(":hover"),
    );
  }

  function resumeMarquee(fromX: number) {
    const track = trackRef.current;
    if (!track || !loopWidthRef.current) return;
    const wrapped = wrapOffset(fromX);
    const ratio = Math.min(1, Math.abs(wrapped) / loopWidthRef.current);
    const progress = ar ? 1 - ratio : ratio;
    track.classList.remove("is-nudging");
    track.style.transition = "";
    track.style.animation = "none";
    track.style.transform = "";
    void track.offsetWidth;
    track.style.animation = "";
    track.style.animationDelay = `${-progress * (MARQUEE_MS / 1000)}s`;
    holdRef.current = false;
  }

  function measure() {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const cardWidth = viewport.clientWidth / visible;
    cardWidthRef.current = cardWidth;
    track.querySelectorAll<HTMLElement>(".home-new-brands-card").forEach((card) => {
      card.style.width = `${cardWidth}px`;
      card.style.flexBasis = `${cardWidth}px`;
    });
    loopWidthRef.current = loop ? track.scrollWidth / 2 : 0;
  }

  useLayoutEffect(() => {
    function update() {
      setVisible(visibleCount(window.innerWidth));
    }
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useLayoutEffect(() => {
    measure();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [brands.length, visible, slides.length, loop]);

  useLayoutEffect(() => () => clearNudge(), []);

  function nudge(dir: -1 | 1) {
    const track = trackRef.current;
    if (!loop || !track || cardWidthRef.current <= 0) return;
    const current = readTranslateX(track);
    holdRef.current = true;
    const next = current + (ar ? dir : -dir) * cardWidthRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    clearNudge();
    track.style.animation = "none";
    track.style.transition = "none";
    track.style.transform = `translate3d(${current}px, 0, 0)`;
    void track.offsetWidth;

    const finish = () => {
      const wrapped = wrapOffset(next);
      setManualOffset(wrapped);
      if (!isHovering()) resumeMarquee(wrapped);
    };

    if (reduce) {
      finish();
      return;
    }

    nudgingRef.current = true;
    track.classList.add("is-nudging");
    track.style.transition = "";
    track.style.transform = `translate3d(${next}px, 0, 0)`;

    const onEnd = (event: TransitionEvent) => {
      if (event.target !== track || event.propertyName !== "transform") return;
      track.removeEventListener("transitionend", onEnd);
      if (nudgeTimer.current) {
        window.clearTimeout(nudgeTimer.current);
        nudgeTimer.current = 0;
      }
      nudgingRef.current = false;
      finish();
    };
    track.addEventListener("transitionend", onEnd);
    nudgeTimer.current = window.setTimeout(() => {
      track.removeEventListener("transitionend", onEnd);
      nudgingRef.current = false;
      finish();
    }, 560);
  }

  function releaseHold() {
    const track = trackRef.current;
    if (!holdRef.current || !track || draggingRef.current) return;
    resumeMarquee(readTranslateX(track));
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const track = trackRef.current;
    if (!loop || !track) return;
    draggedRef.current = false;
    clearNudge();
    dragStartX.current = event.clientX;
    dragStartOffset.current = readTranslateX(track);
    holdRef.current = true;
    draggingRef.current = true;
    setManualOffset(dragStartOffset.current);
    setDragging(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Pointer capture is unavailable for some synthetic events. */
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const delta = event.clientX - dragStartX.current;
    if (Math.abs(delta) > DRAG_THRESHOLD) draggedRef.current = true;
    setManualOffset(dragStartOffset.current + delta);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const track = trackRef.current;
    draggingRef.current = false;
    setDragging(false);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* Ignore capture release failures from synthetic events. */
    }
    if (track && !isHovering()) {
      resumeMarquee(readTranslateX(track));
    }
  }

  const originLabel = (code: string) => {
    if (!code) return "";
    const region = code.trim().toUpperCase();
    try {
      return (
        new Intl.DisplayNames([ar ? "ar" : "en"], { type: "region" }).of(
          region,
        ) || region
      );
    } catch {
      return region;
    }
  };

  return (
    <div
      className={cn("home-new-brands", dragging && "is-dragging")}
      onMouseLeave={releaseHold}
    >
      <h2
        className="home-new-brands-heading"
        style={{ fontFamily: '"Liberation Serif", serif' }}
      >
        {ar ? "علامات مختارة" : "Featured Brands"}
      </h2>

      <div
        ref={viewportRef}
        className="home-new-brands-viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {loading && brands.length === 0 ? (
          <div className="home-new-brands-skeletons">
            {Array.from({ length: Math.ceil(visible) }).map((_, i) => (
              <span key={i} className="home-new-brands-skeleton" />
            ))}
          </div>
        ) : (
          <div
            ref={trackRef}
            className={cn("home-new-brands-track", loop && "is-marquee", ar && "is-rtl")}
          >
            {slides.map((brand, slideIndex) => {
              const brandIndex = brands.length ? slideIndex % brands.length : 0;
              const tone = toneFor(brandIndex, brands.length);
              const clone = loop && slideIndex >= brands.length;
              return (
                <Link
                  key={`${brand.slug}-${slideIndex}`}
                  href={`/brands/${brand.slug}`}
                  aria-hidden={clone || undefined}
                  tabIndex={clone ? -1 : undefined}
                  draggable={false}
                  onClick={(event) => {
                    if (draggedRef.current) {
                      event.preventDefault();
                      event.stopPropagation();
                    }
                  }}
                  className={cn(
                    "home-new-brands-card",
                    tone.light && "is-light",
                  )}
                >
                  <span
                    className="home-new-brands-card-inner"
                    style={{ background: tone.background }}
                  >
                    {brand.logo ? (
                      <img src={brand.logo} alt="" draggable={false} />
                    ) : (
                      <span className="home-new-brands-name">
                        {ar ? brand.nameAr : brand.name}
                      </span>
                    )}
                    {brand.origin ? (
                      <span className="home-new-brands-origin">
                        {originLabel(brand.origin)}
                      </span>
                    ) : null}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="home-new-brands-arrows">
        <button
          type="button"
          aria-label={ar ? "العلامات السابقة" : "Previous brands"}
          disabled={!loop}
          onClick={() => nudge(-1)}
          className="home-new-cats-arrow"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          aria-label={ar ? "العلامات التالية" : "Next brands"}
          disabled={!loop}
          onClick={() => nudge(1)}
          className="home-new-cats-arrow"
        >
          <ChevronRight className="size-4 rtl:rotate-180" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}
