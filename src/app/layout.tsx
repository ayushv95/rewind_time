import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";

export const metadata: Metadata = {
  title: { default: "rewind_time — Your year, understood.", template: "%s | rewind_time" },
  description: "Bring your records together, understand the evidence behind your year, and shape what comes next.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a href="#main-content" className="skip-link">Skip to content</a><AuthProvider>{children}</AuthProvider></body></html>;
}
