import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function EmptyState({ icon: Icon, title, description, phase }: { icon: LucideIcon; title: string; description: string; phase: string }) {
  return <Card className="flex min-h-80 flex-col items-center justify-center px-6 py-14 text-center"><span className="mb-6 flex size-14 items-center justify-center rounded-full border border-border bg-background text-primary"><Icon size={23} aria-hidden="true" /></span><h2 className="text-2xl font-medium tracking-tight">{title}</h2><p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground">{description}</p><span className="mt-6 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">{phase}</span><Button asChild variant="ghost" className="mt-5"><Link href="/#how-it-works">Explore the approach <ArrowUpRight /></Link></Button></Card>;
}
