import Link from "next/link";
import { cn } from "@/lib/utils";

export function KhamLockup({
  className,
  tone = "green",
}: {
  className?: string;
  tone?: "green" | "white";
}) {
  const src =
    tone === "white"
      ? "/brand/kham-cairo-white.png"
      : "/brand/kham-cairo-green.png";

  return (
    <Link
      href="/"
      aria-label="KHAM Cairo home"
      className={cn("inline-flex items-center justify-center justify-self-center", className)}
    >
      <img
        src={src}
        alt="KHAM Cairo"
        width={168}
        height={65}
        className="h-auto w-[140px] sm:w-[152px]"
      />
    </Link>
  );
}
