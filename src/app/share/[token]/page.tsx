import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { adminClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const hash = createHash("sha256").update(token).digest("hex");
  const { data } = await adminClient()
    .from("story_snapshots")
    .select("data,revoked")
    .eq("token_hash", hash)
    .eq("revoked", false)
    .maybeSingle();
  if (!data) notFound();
  const story = data.data as {
    title: string;
    subtitle: string;
    chapters: { heading: string; narrative: string }[];
  };
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-16">
      <p className="eyebrow text-primary">rewind_time / shared reflection</p>
      <h1 className="editorial text-6xl">{story.title}</h1>
      <p className="text-lg text-muted-foreground">{story.subtitle}</p>
      {story.chapters.map((chapter) => (
        <section key={chapter.heading} className="border-t border-border pt-6">
          <h2 className="editorial text-3xl">{chapter.heading}</h2>
          <p className="analysis-copy mt-4">{chapter.narrative}</p>
        </section>
      ))}
    </main>
  );
}
