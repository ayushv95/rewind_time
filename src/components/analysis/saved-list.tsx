"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function SavedList() {
  const { session } = useAuth();
  return <SavedListContent key={session?.user.id ?? "signed-out"} />;
}
function SavedListContent() {
  const { session, loading, error } = useAuth();
  const [items, setItems] = useState<
      { id: string; title: string; year: number; status: string }[] | null
    >(null),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!session) return;
    const abort = new AbortController();
    void fetch("/api/analyses", {
      headers: { Authorization: `Bearer ${session.access_token}` },
      signal: abort.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setItems(body.analyses);
      })
      .catch((error) => {
        if (!abort.signal.aborted)
          setNotice(error.message ?? "Saved analyses could not be loaded.");
      });
    return () => abort.abort();
  }, [session]);
  if (loading) return <p role="status">Checking account…</p>;
  if (!session)
    return (
      <div className="space-y-5">
        <p>{error ?? "Sign in to see your private analyses."}</p>
        <Button asChild>
          <Link href="/account">Open account</Link>
        </Button>
      </div>
    );
  return (
    <div className="space-y-5">
      <p role="status">
        {notice ||
          (items === null
            ? "Loading saved analyses…"
            : items.length
              ? "Your most recent saved analyses"
              : "No saved analyses yet.")}
      </p>
      {items?.map((item) => (
        <Card
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-4 p-6"
        >
          <div>
            <h2 className="text-xl">{item.title}</h2>
            <p className="mt-2 text-muted-foreground">
              {item.year} · {item.status}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={`/analyses/${item.id}`}>Open reflection</Link>
          </Button>
        </Card>
      ))}
      <Button asChild>
        <Link href="/new">Bring your records</Link>
      </Button>
    </div>
  );
}
