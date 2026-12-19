import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, FolderOpen } from "lucide-react";
import { Brand } from "@/components/brand";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Start your reflection" };
export default function NewAnalysis() {
  return <div className="mx-auto max-w-4xl px-6"><header className="flex min-h-24 items-center justify-between gap-4 border-b border-border"><Brand /><Link href="/" className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={15} /> Home</Link></header><main id="main-content" className="py-14 sm:py-20"><p className="eyebrow mb-4 text-primary">Start with what you have</p><h1 className="editorial text-5xl tracking-tight sm:text-6xl">Every record is a piece<br />of a bigger story.</h1><p className="mb-10 mt-6 max-w-xl text-sm leading-7 text-muted-foreground">This is the future home of your new analysis. The foundation is ready to explore; uploading and processing your records comes next.</p><EmptyState icon={FolderOpen} title="Not accepting files just yet." description="File upload, year selection, and data preview are planned for Phase 2. No analysis is created here, and no files or personal information are collected." phase="Available in Phase 2" /><div className="mt-7 flex flex-wrap items-center justify-between gap-4"><p className="text-xs text-muted-foreground">Planned formats: CSV, TXT, JSON, and PDF</p><Button asChild><Link href="/demo">Explore the empty demo <ArrowRight /></Link></Button></div></main></div>;
}
