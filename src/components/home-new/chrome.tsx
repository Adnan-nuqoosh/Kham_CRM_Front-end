"use client";

import { useEffect, useRef, useState } from "react";
import { HomeNewHeader, HomeNewTopBar } from "@/components/home-new/header";
import { cn } from "@/lib/utils";

type ChromeMode = "top" | "pinned" | "hidden";

const TOP_OFFSET = 12;
const DIRECTION_DELTA = 8;

export function HomeNewChrome({ overlay = false }: { overlay?: boolean }) {
  const [mode, setMode] = useState<ChromeMode>("top");
  const lastY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    lastY.current = window.scrollY;

    const update = () => {
      const y = window.scrollY;
      const delta = y - lastY.current;

      if (y <= TOP_OFFSET) {
        setMode("top");
      } else if (delta > DIRECTION_DELTA) {
        setMode("hidden");
      } else if (delta < -DIRECTION_DELTA) {
        setMode("pinned");
      }

      lastY.current = y;
      ticking.current = false;
    };

    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={cn(
        "home-new-chrome",
        overlay ? "is-overlay" : "is-flow",
        mode === "top" && "is-top",
        mode === "pinned" && "is-pinned",
        mode === "hidden" && "is-hidden",
      )}
    >
      <HomeNewTopBar solid={!overlay} />
      <HomeNewHeader bordered={!overlay} />
    </div>
  );
}
