"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Brand } from "@/components/brand";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { sections } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function AnalysisShell({
  base,
  year,
  title,
  demo,
  status,
  children,
}: {
  base: string;
  year: number;
  title: string;
  demo: boolean;
  status: string;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const entries = Object.entries(sections);
  function links(bottom = false) {
    return entries
      .filter(
        ([key]) =>
          !bottom || ["overview", "timeline", "analyst", "story"].includes(key),
      )
      .map(([key, section]) => {
        const href = key === "overview" ? base : `${base}/${key}`;
        return (
          <Link
            key={key}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-md px-3 py-3",
              bottom ? "justify-center text-xs" : "text-base",
              path === href
                ? "bg-accent text-primary"
                : "text-muted-foreground hover:bg-card hover:text-foreground",
            )}
          >
            {section.label}
          </Link>
        );
      });
  }
  return (
    <div className="mx-auto max-w-[1600px] lg:grid lg:min-h-screen lg:grid-cols-[248px_1fr]">
      <aside className="hidden border-r border-border p-7 lg:flex lg:flex-col">
        <Brand />
        <p className="eyebrow mt-10 text-primary">{year} / Your reflection</p>
        <p className="my-4 leading-7">{title}</p>
        <nav aria-label="Reflection navigation" className="space-y-1">
          {links()}
        </nav>
        <div className="mt-auto border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">
            {demo
              ? "Synthetic demo · Alex is fictional"
              : "Private account · Never public"}
          </p>
          <Link
            href={demo ? "/new" : "/analyses"}
            className="mt-4 block py-3 text-sm text-primary"
          >
            {demo ? "Bring your own records" : "All saved analyses"}
          </Link>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-4 sm:px-7">
          <div className="lg:hidden">
            <Brand />
          </div>
          <p className="hidden text-sm text-muted-foreground lg:block">
            {demo
              ? "Synthetic demo · Curated interpretation"
              : "Private reflection"}{" "}
            · {year}
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs text-primary">
              {demo
                ? "Synthetic demo"
                : status === "analyzing"
                  ? "Interpreting…"
                  : "Private"}
            </span>
            <div className="lg:hidden">
              <Sheet
                key={path}
                title={`${year} / Your reflection`}
                description={title}
                trigger={
                  <Button variant="outline" aria-label="Open navigation">
                    <Menu />
                  </Button>
                }
              >
                <nav
                  aria-label="All reflection navigation"
                  className="space-y-2"
                >
                  {links()}
                  <Link href="/new" className="flex min-h-11 items-center px-3 text-primary">New analysis</Link>
                  {!demo && <Link href="/analyses" className="flex min-h-11 items-center px-3 text-primary">All saved analyses</Link>}
                </nav>
              </Sheet>
            </div>
            <Link
              href="/new"
              className="hidden min-h-11 items-center px-3 text-sm text-primary sm:flex"
            >
              New analysis
            </Link>
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-[1440px] px-4 py-8 pb-28 sm:px-7 lg:px-12 lg:py-12"
        >
          {children}
        </main>
        <nav
          aria-label="Quick reflection navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-background p-2 lg:hidden"
        >
          {links(true)}
        </nav>
      </div>
    </div>
  );
}
