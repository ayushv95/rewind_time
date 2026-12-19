import type { Metadata } from "next";
import { SectionPage } from "@/components/section-page";

export const metadata: Metadata = { title: "Demo overview" };
export default function DemoPage() { return <SectionPage sectionKey="overview" />; }
