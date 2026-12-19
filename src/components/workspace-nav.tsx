"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartNoAxesCombined, Compass, MessageCircle, Route, Sprout } from "lucide-react";
import { sections } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const icons = [ChartNoAxesCombined, Route, Compass, MessageCircle, Sprout, BookOpen];

export function WorkspaceNav() {
  const pathname = usePathname();
  return <nav aria-label="Reflection navigation" className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">{Object.entries(sections).map(([key, section], index) => {
    const href = key === "overview" ? "/demo" : `/demo/${key}`;
    const active = pathname === href;
    const Icon = icons[index];
    return <Link key={key} href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 py-3 text-sm transition-colors", active ? "bg-accent text-primary" : "text-muted-foreground hover:bg-card hover:text-foreground")}><Icon size={17} aria-hidden="true" />{section.label}</Link>;
  })}</nav>;
}
