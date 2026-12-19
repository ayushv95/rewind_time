import { BookOpen, Compass } from "lucide-react";
import { sections, type SectionKey } from "@/lib/navigation";
import { EmptyState } from "@/components/empty-state";

export function SectionPage({ sectionKey }: { sectionKey: SectionKey }) {
  const section = sections[sectionKey];
  return <><p className="eyebrow mb-4 text-primary">{section.eyebrow}</p><h1 className="editorial mb-9 max-w-3xl text-4xl leading-tight tracking-tight sm:text-5xl">{section.title}</h1><EmptyState icon={sectionKey === "story" ? BookOpen : Compass} title={section.emptyTitle} description={section.description} phase={section.phase} /><div className="mt-8 flex flex-wrap justify-between gap-3 text-xs leading-6 text-muted-foreground"><p>Evidence before interpretation. Always.</p><p>No records · No generated results</p></div></>;
}
