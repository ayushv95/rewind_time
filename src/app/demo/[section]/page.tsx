import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionPage } from "@/components/section-page";
import { sections, type SectionKey } from "@/lib/navigation";

type Props = { params: Promise<{ section: string }> };
function isSection(value: string): value is SectionKey { return Object.hasOwn(sections, value) && value !== "overview"; }
export function generateStaticParams() { return Object.keys(sections).filter(key => key !== "overview").map(section => ({ section })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { title: isSection(section) ? sections[section].label : "Page not found" };
}
export default async function DemoSection({ params }: Props) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  return <SectionPage sectionKey={section} />;
}
