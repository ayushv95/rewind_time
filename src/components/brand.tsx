import Link from "next/link";
import { Rewind } from "lucide-react";

export function Brand() {
  return <Link href="/" aria-label="rewind_time home" className="inline-flex items-center gap-3 text-lg font-semibold tracking-tight"><span className="flex size-8 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary"><Rewind size={17} aria-hidden="true" /></span><span>rewind<span className="text-primary">_</span>time</span></Link>;
}

