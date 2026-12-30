"use client";

import type { CSSProperties } from "react";
import { KHAM_K_PATH } from "@/lib/kham-k-path";
import { cn } from "@/lib/utils";

type SpinnerTone = "forest" | "cream" | "gold";

const TONE: Record<SpinnerTone, { stroke: string; track: string }> = {
  forest: { stroke: "#1F3A24", track: "#E6D9C8" },
  cream: { stroke: "#F6F3EE", track: "rgb(246 243 238 / 0.28)" },
  gold: { stroke: "#C4A46A", track: "#E8DCC8" },
};

export function processingLabel(ar: boolean) {
  return ar ? "جارٍ المعالجة" : "Processing";
}

export function KRingSpinner({
  size = 22,
  tone = "forest",
  className,
}: {
  size?: number;
  tone?: SpinnerTone;
  className?: string;
}) {
  const colors = TONE[tone];
  return (
    <svg
      className={cn("kham-k-spinner", className)}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
    >
      <circle
        cx="16"
        cy="16"
        r="13"
        fill="none"
        stroke={colors.track}
        strokeWidth="1.6"
      />
      <circle
        className="kham-k-spinner-arc"
        cx="16"
        cy="16"
        r="13"
        fill="none"
        stroke={colors.stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="22 60"
      />
      <g transform="translate(16 16.1) scale(0.072) translate(-116 -122.5)">
        <path d={KHAM_K_PATH} fill={colors.stroke} />
      </g>
    </svg>
  );
}

export function ButtonBusy({
  label,
  tone = "cream",
}: {
  label: string;
  tone?: SpinnerTone;
}) {
  return (
    <span className="kham-btn-busy">
      <KRingSpinner size={20} tone={tone} />
      <span>{label}</span>
    </span>
  );
}

export function InlineMicroSpinner({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn("kham-micro-loader", className)}
      role="status"
      aria-live="polite"
    >
      <span className="kham-micro-loader-label">{label}</span>
      <KRingSpinner size={20} tone="gold" />
    </div>
  );
}

export function SectionLoader({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("kham-section-loader", className)}>
      <InlineMicroSpinner label={label} />
    </div>
  );
}

export function ProductSkeletonCard({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={cn("kham-skel-card", className)} style={style} aria-hidden>
      <div className="kham-skel-media kham-shimmer" />
      <div className="kham-skel-line kham-shimmer is-lg" />
      <div className="kham-skel-line kham-shimmer is-md" />
      <div className="kham-skel-line kham-shimmer is-sm" />
      <div className="kham-skel-pill kham-shimmer" />
    </div>
  );
}

export function ProductSkeletonGrid({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "shop-product-grid grid grid-cols-2 gap-[15px] md:grid-cols-3 xl:grid-cols-4",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProductSkeletonCard key={index} />
      ))}
    </div>
  );
}
