import { AnalysisShell } from "@/components/analysis/shell";
import { getDemoAnalysis } from "@/lib/demo/analysis";
export default async function DemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const demo = await getDemoAnalysis();
  return (
    <AnalysisShell
      base="/demo"
      year={demo.year}
      title={demo.title}
      demo
      status="complete"
    >
      {children}
    </AnalysisShell>
  );
}
