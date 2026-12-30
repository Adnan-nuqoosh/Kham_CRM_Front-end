import type { Metadata, Viewport } from "next";
import { MonogramLoader } from "@/components/MonogramLoader";
import { SiteShell } from "@/components/layout/site-shell";
import "./globals.css";
import "./home.css";

export const metadata: Metadata = {
  title: "KHAM Cairo",
  description:
    "A curated marketplace of authentic beauty, wellness and lifestyle brands from Egypt, Morocco and around the world.",
  icons: {
    icon: [
      { url: "/brand/kham-cairo-favicon.ico", sizes: "any" },
      { url: "/brand/kham-cairo-favicon.png", type: "image/png" },
    ],
    shortcut: "/brand/kham-cairo-favicon.ico",
    apple: "/brand/kham-cairo-favicon.png",
  },
  openGraph: {
    title: "KHAM Cairo",
    description:
      "A curated marketplace of authentic beauty, wellness and lifestyle brands from Egypt, Morocco and around the world.",
    images: ["/og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#2A3128",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-ink">
        <MonogramLoader />
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
