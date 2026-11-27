import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/meta";
import { AuthFrame, GoogleButton, safeRedirect, resolvePostAuthDestination } from "@/components/quittou/Auth";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => (typeof s["redirect"] === "string" ? { redirect: s["redirect"] as string } : {}),
  head: pageHead("Entrar", "Entre no Quittou para acompanhar as contas do seu espaço."),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in (or just back from Google): go straight to the app.
  useEffect(() => {
    const go = () => {
      const saved = sessionStorage.getItem("quittou-after-login"); sessionStorage.removeItem("quittou-after-login");
      void resolvePostAuthDestination(redirect ?? saved ?? undefined).then(to => navigate({ to, replace: true }));
    };
    void supabase.auth.getSession().then(({ data }) => { if (data.session) go(); });
    const { data } = supabase.auth.onAuthStateChange((e, session) => { if (e === "SIGNED_IN" && session) go(); });
    return () => data.subscription.unsubscribe();
  }, [navigate, redirect]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error(error.message.includes("confirm") ? "Confirme seu e-mail antes de entrar." : "E-mail ou senha incorretos.");
  };

  return (
    <AuthFrame foot={<>Ainda não tem conta? <Link to="/cadastro" search={{ redirect }} className="auth-link">Criar minha conta</Link></>}>
      <h1 className="auth-title">Entrar</h1>
      <p className="auth-sub">Que bom ver você de novo.</p>
      <form className="grid gap-3" onSubmit={submit}>
        <label className="flow-label">E-mail<input className="field" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="flow-label">Senha<input className="field" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <Link to="/recuperar-senha" className="auth-link text-sm justify-self-end">Esqueci minha senha</Link>
        <button className="btn-primary" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
      <div className="auth-or"><span>ou</span></div>
      <GoogleButton redirect={redirect} />
    </AuthFrame>
  );
}
