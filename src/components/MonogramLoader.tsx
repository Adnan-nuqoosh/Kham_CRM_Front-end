"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { KHAM_K_PATH } from "@/lib/kham-k-path";

const VIEW = 240;
const CENTER = VIEW / 2;
const RADIUS = 96;
const STROKE = 7.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const LOADING_CAP = 90;
const FADE_MS = 450;
const FOREST = "#1F3A24";
const TRACK = "#E6D9C8";
const GOLD = "#D7B377";
const CREAM = "#FAF6F1";

type MonogramLoaderProps = {
  forceVisible?: boolean;
  progress?: number;
  onComplete?: () => void;
  monogram?: ReactNode;
  monogramSrc?: string;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function beadPoint(progress: number) {
  const angle = -Math.PI / 2 + (clamp(progress, 0, 100) / 100) * Math.PI * 2;
  return {
    x: CENTER + RADIUS * Math.cos(angle),
    y: CENTER + RADIUS * Math.sin(angle),
  };
}

export function MonogramLoader({
  forceVisible = false,
  progress,
  onComplete,
  monogram,
  monogramSrc,
}: MonogramLoaderProps) {
  const glowId = useId().replace(/:/g, "");
  const [mounted, setMounted] = useState(true);
  const [visibleProgress, setVisibleProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const progressRef = useRef(0);
  const loadedRef = useRef(false);
  const reducedRef = useRef(false);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const controlled = typeof progress === "number";

  onCompleteRef.current = onComplete;

  useEffect(() => {
    reducedRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    loadedRef.current = document.readyState === "complete";

    const onLoad = () => {
      loadedRef.current = true;
    };
    window.addEventListener("load", onLoad);

    let frame = 0;
    let fadeTimer = 0;
    const started = performance.now();
    completedRef.current = false;

    const finish = () => {
      if (forceVisible || completedRef.current) return;
      completedRef.current = true;
      progressRef.current = 100;
      setVisibleProgress(100);
      setExiting(true);
      fadeTimer = window.setTimeout(() => {
        setMounted(false);
        onCompleteRef.current?.();
      }, reducedRef.current ? 0 : FADE_MS);
    };

    const tick = (now: number) => {
      const current = progressRef.current;
      let target = current;

      if (typeof progress === "number") {
        target = clamp(progress, 0, 100);
      } else if (!loadedRef.current) {
        const elapsed = now - started;
        target = Math.min(LOADING_CAP, 8 + elapsed / 28);
      } else {
        target = 100;
      }

      const next = reducedRef.current
        ? target
        : current + (target - current) * 0.085;
      const settled = Math.abs(target - next) < 0.2 ? target : next;
      progressRef.current = settled;
      setVisibleProgress(settled);

      const reachedEnd =
        settled >= 99.4 &&
        (typeof progress === "number" ? progress >= 100 : loadedRef.current);

      if (reachedEnd) {
        finish();
        return;
      }

      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(fadeTimer);
      window.removeEventListener("load", onLoad);
    };
  }, [forceVisible, progress]);

  useEffect(() => {
    if (!mounted) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mounted]);

  if (!mounted && !forceVisible) return null;

  const shown = forceVisible && !mounted ? 100 : visibleProgress;
  const dashOffset = CIRCUMFERENCE * (1 - shown / 100);
  const bead = beadPoint(shown);
  const label = `Loading ${Math.round(shown)}%`;

  return (
    <div
      className={`monogram-loader${exiting && !forceVisible ? " is-exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={label}
      style={{ background: CREAM }}
    >
      <span className="monogram-loader-sr">{label}</span>
      <div className="monogram-loader-stage">
        <svg
          viewBox={`0 0 ${VIEW} ${VIEW}`}
          className="monogram-loader-svg"
          aria-hidden="true"
        >
          <defs>
            <filter
              id={`monogram-bead-glow-${glowId}`}
              x="-80%"
              y="-80%"
              width="260%"
              height="260%"
            >
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke={TRACK}
            strokeWidth={STROKE}
            strokeLinecap="round"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke={FOREST}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${CENTER} ${CENTER})`}
          />
          <circle
            cx={bead.x}
            cy={bead.y}
            r="7.5"
            fill={GOLD}
            opacity="0.28"
            filter={`url(#monogram-bead-glow-${glowId})`}
          />
          <circle cx={bead.x} cy={bead.y} r="4.4" fill={GOLD} />
          {monogramSrc ? (
            <image
              href={monogramSrc}
              x="78"
              y="78"
              width="84"
              height="84"
              preserveAspectRatio="xMidYMid meet"
            />
          ) : monogram ? (
            <g transform="translate(120 120)">{monogram}</g>
          ) : (
            <g transform="translate(120 121) scale(0.56) translate(-116 -122.5)">
              <path d={KHAM_K_PATH} fill={FOREST} />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

export default MonogramLoader;
