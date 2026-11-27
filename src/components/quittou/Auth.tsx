import { supabase } from "@/integrations/supabase/client";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { signInWithGoogle } from "@/lib/oauth-native";

/** Shared frame for login, sign-up, password and invite screens. */
export function AuthFrame({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="auth-page">
      <header className="auth-top"><Link to="/" className="wordmark">Quittou</Link></header>
      <main className="auth-card">{children}</main>
      {foot && <p className="auth-foot">{foot}</p>}
    </div>
  );
}

/** Only same-site paths are allowed as a post-login destination. */
export const safeRedirect = (r?: string) => (r && r.startsWith("/") && !r.startsWith("//") ? r : "/app");

/** Single place that decides where a signed-in person lands: invite links win, otherwise /app only when they already have an active space, else /onboarding. */
export async function resolvePostAuthDestination(redirect?: string): Promise<string> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return "/login";
  const wanted = safeRedirect(redirect);
  if (wanted.startsWith("/convite/")) return wanted;
  const { data: mem, error } = await supabase.from("household_members").select("household_id").eq("user_id", u.user.id).eq("status", "active").limit(1).maybeSingle();
  if (error) console.error("[quittou] membership lookup failed", error);
  if (!mem) return "/onboarding";
  return wanted.startsWith("/app") ? wanted : "/app";
}

export function GoogleButton({ redirect, label = "Continuar com Google" }: { redirect?: string | undefined; label?: string }) {
  const go = async () => {
    try {
      const r = await signInWithGoogle(redirect);
      if (r && "error" in r && r.error) {
        toast.error("Não foi possível entrar com Google");
      }
    } catch (err) {
      console.error(err);
      toast.error("Erro ao iniciar login com Google");
    }
  };
  return (
    <button type="button" className="btn-glass auth-google" onClick={go}>
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3Z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"/></svg>
      {label}
    </button>
  );
}
