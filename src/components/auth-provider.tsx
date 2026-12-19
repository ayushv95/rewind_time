"use client";
import { createContext, useContext, useEffect, useState } from "react";
import {
  createClient,
  type SupabaseClient,
  type Session,
} from "@supabase/supabase-js";

interface AuthState {
  client: SupabaseClient | null;
  session: Session | null;
  loading: boolean;
  error: string | null;
}
const AuthContext = createContext<AuthState>({
  client: null,
  session: null,
  loading: true,
  error: null,
});
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    client: null,
    session: null,
    loading: true,
    error: null,
  });
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    void fetch("/api/config", { cache: "no-store" })
      .then((response) => response.json())
      .then(async (config) => {
        if (cancelled) return;
        if (!config.configured) {
          setState({
            client: null,
            session: null,
            loading: false,
            error:
              "Private storage is not configured. The synthetic demo and upload preview remain available.",
          });
          return;
        }
        const client = createClient(config.url, config.key);
        const { data } = await client.auth.getSession();
        if (cancelled) return;
        setState({
          client,
          session: data.session,
          loading: false,
          error: null,
        });
        const { data: subscription } = client.auth.onAuthStateChange(
          (_event, session) => {
            if (!cancelled)
              setState({ client, session, loading: false, error: null });
          },
        );
        unsubscribe = () => subscription.subscription.unsubscribe();
      })
      .catch(() => {
        if (!cancelled)
          setState({
            client: null,
            session: null,
            loading: false,
            error:
              "Account configuration could not be loaded. Refresh to retry.",
          });
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  return useContext(AuthContext);
}
