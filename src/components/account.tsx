"use client";
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "./auth-provider";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

export function Account() {
  const { client, session, loading, error } = useAuth();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  if (loading) return <p role="status">Loading account configuration…</p>;
  if (error)
    return (
      <Card className="p-6">
        <p role="status">{error}</p>
        <Link className="mt-5 inline-block text-primary underline" href="/demo">
          Explore the synthetic demo
        </Link>
      </Card>
    );
  if (session)
    return (
      <Card className="space-y-5 p-6">
        <p>Signed in as {session.user.email}.</p>
        <Button asChild>
          <Link href="/analyses">Open saved analyses</Link>
        </Button>
        <Button
          variant="outline"
          onClick={async () => {
            await client?.auth.signOut();
          }}
        >
          Sign out
        </Button>
        <p className="text-muted-foreground">
          If you signed in from an upload preview, return to that tab to
          continue.
        </p>
      </Card>
    );
  return (
    <Card className="p-6">
      <form
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!client) return;
          setBusy(true);
          setNotice("");
          try {
            const result =
              mode === "signin"
                ? await client.auth.signInWithPassword({ email, password })
                : await client.auth.signUp({ email, password });
            setNotice(
              result.error
                ? "Sign-in could not be completed. Check your details, email confirmation, and account configuration."
                : mode === "signup" && !result.data.session
                  ? "Check your email to confirm your account, then sign in here."
                  : "Signed in.",
            );
            setPassword("");
          } catch {
            setNotice("Account service is unavailable. Please retry.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 className="text-xl">
          {mode === "signin"
            ? "Sign in to your private workspace"
            : "Create a private workspace"}
        </h2>
        <label className="block">
          Email
          <input
            required
            autoComplete="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="form-control mt-2"
          />
        </label>
        <label className="block">
          Password
          <input
            required
            minLength={8}
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="form-control mt-2"
          />
        </label>
        <Button disabled={busy}>
          {busy
            ? "Connecting…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        >
          {mode === "signin" ? "Create an account" : "Use an existing account"}
        </Button>
        <p role="status">{notice}</p>
      </form>
    </Card>
  );
}
