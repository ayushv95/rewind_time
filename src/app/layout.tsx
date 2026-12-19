import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "rewind_time — Your year, understood.", template: "%s | rewind_time" },
  description: "An evidence-led approach to reflecting on your year and making the next one intentional. Phase 1 foundation preview.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a href="#main-content" className="skip-link">Skip to content</a>{children}</body></html>;
}
