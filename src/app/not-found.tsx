import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main id="main-content" className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center px-6"><p className="eyebrow text-primary">404 · A missing page</p><h1 className="editorial mt-5 text-5xl">Let’s retrace our steps.</h1><p className="my-6 leading-7 text-muted-foreground">This page doesn’t exist. Your reflection starts back at home.</p><Button asChild><Link href="/">Back to home</Link></Button></main>;
}
