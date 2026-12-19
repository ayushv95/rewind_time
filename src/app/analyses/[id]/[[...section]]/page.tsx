import { notFound } from "next/navigation";
import { PrivateWorkspace } from "@/components/analysis/private-workspace";
import { sections } from "@/lib/navigation";
export default async function AnalysisPage({
  params,
}: {
  params: Promise<{ id: string; section?: string[] }>;
}) {
  const { id, section } = await params;
  if (
    (section?.length ?? 0) > 1 ||
    (section && !Object.hasOwn(sections, section[0]))
  )
    notFound();
  return <PrivateWorkspace id={id} section={section?.[0] ?? "overview"} />;
}
