import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/brand";
import { UploadWorkspace } from "@/components/ingestion/upload-workspace";
import { getIngestionLimits } from "@/lib/ingestion/limits";

export const metadata: Metadata = { title: "Bring your records" };
export const dynamic = "force-dynamic";

export default function NewAnalysis() {
  return <div className="mx-auto max-w-4xl px-6">
    <header className="flex min-h-24 items-center justify-between gap-4 border-b border-border"><Brand /><Link href="/" className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={15} /> Home</Link></header>
    <main id="main-content" className="py-14 sm:py-20"><p className="eyebrow mb-4 text-primary">Start with what you have</p><h1 className="editorial text-5xl tracking-tight sm:text-6xl">Every record is a piece<br />of a bigger story.</h1><p className="mb-10 mt-6 max-w-xl text-sm leading-7 text-muted-foreground">Bring your files together, see what they contain, and make sure the details are right. Understanding starts with the evidence.</p><UploadWorkspace limits={getIngestionLimits()} initialYear={new Date().getFullYear()} /><p className="mt-10 text-sm text-muted-foreground">Prefer to explore first? <Link href="/demo" className="text-primary underline underline-offset-4">Explore the fictional demo</Link></p></main>
  </div>;
}
