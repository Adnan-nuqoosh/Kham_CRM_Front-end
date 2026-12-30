import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Unsubscribe | KHAM Cairo",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function NewsletterUnsubscribeLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
