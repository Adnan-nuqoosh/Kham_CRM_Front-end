"use client";

import { useMemo } from "react";
import { encodeCode128B } from "@/lib/barcode/code128";
import { cn } from "@/lib/utils";

export function Code128Barcode({
  value,
  className,
  showText = true,
}: {
  value: string;
  className?: string;
  showText?: boolean;
}) {
  const drawn = useMemo(() => {
    try {
      const encoded = encodeCode128B(value);
      const quiet = 10;
      const modules = [
        ...Array<boolean>(quiet).fill(false),
        ...encoded,
        ...Array<boolean>(quiet).fill(false),
      ];
      const rects: { x: number; w: number }[] = [];
      let x = 0;
      for (let i = 0; i < modules.length; ) {
        if (!modules[i]) {
          x += 1;
          i += 1;
          continue;
        }
        let run = 1;
        while (modules[i + run]) run += 1;
        rects.push({ x, w: run });
        x += run;
        i += run;
      }
      return { width: modules.length, rects };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Invalid barcode.",
      };
    }
  }, [value]);

  if ("error" in drawn) {
    return <p className="text-xs text-olive">{drawn.error}</p>;
  }

  return (
    <div className={cn("inline-block max-w-full bg-white px-2 py-2", className)}>
      <svg
        role="img"
        aria-label={`Code 128 barcode ${value}`}
        viewBox={`0 0 ${drawn.width} 70`}
        preserveAspectRatio="xMidYMid meet"
        className="block h-auto w-full max-w-64"
      >
        <rect width={drawn.width} height="70" fill="#ffffff" />
        {drawn.rects.map((rect) => (
          <rect
            key={`${rect.x}-${rect.w}`}
            x={rect.x}
            y="0"
            width={rect.w}
            height="70"
            fill="#1c1916"
          />
        ))}
      </svg>
      {showText ? (
        <p className="mt-1 text-center font-mono text-[11px] tracking-[0.14em] text-ink">
          {value}
        </p>
      ) : null}
    </div>
  );
}
