"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Sheet({ title, description, trigger, children }: { title: string; description: string; trigger: ReactNode; children: ReactNode }) {
  return <Dialog.Root><Dialog.Trigger asChild>{trigger}</Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-40 bg-black/65" /><Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col border-l border-border bg-background shadow-xl"><header className="border-b border-border p-6 pr-16"><Dialog.Title className="editorial text-3xl">{title}</Dialog.Title><Dialog.Description className="mt-3 leading-7 text-muted-foreground">{description}</Dialog.Description></header><Dialog.Close aria-label="Close panel" className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-md border border-border hover:bg-accent"><X size={18} /></Dialog.Close><div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
