import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/meta";
import { AuthFrame, GoogleButton, safeRedirect, resolvePostAuthDestination } from "@/components/quittou/Auth";

export const Route = createFileRoute("/cadastro")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => (typeof s["redirect"] === "string" ? { redirect: s["redirect"] as string } : {}),
  head: pageHead("Criar conta", "Crie sua conta no Quittou e comece a organizar as contas juntos."),
  component: SignUpPage,
});

const colors = [{ id: "avatar-a", label: "Azul" }, { id: "avatar-b", label: "Lilás" }, { id: "avatar-c", label: "Verde" }, { id: "avatar-d", label: "Amarelo" }, { id: "avatar-e", label: "Pêssego" }];

function SignUpPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", nickname: "", color: "avatar-a" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF(x => ({ ...x, [k]: v }));
  const ok = [f.name.trim().length > 1, /\S+@\S+\.\S+/.test(f.email), f.password.length >= 8 && f.password === f.confirm, true][step];

  const create = async () => {
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim(), password: f.password,
      options: { emailRedirectTo: `${window.location.origin}${safeRedirect(redirect)}`, data: { name: f.name.trim(), nickname: f.nickname.trim() || null, color: f.color } },
    });
    setBusy(false);
    if (error) { toast.error(error.message.includes("registered") ? "Esse e-mail já tem conta. Tente entrar." : error.message); return; }
    if (data.session) navigate({ to: await resolvePostAuthDestination(redirect), replace: true }); else setSent(true);
  };

  if (sent) return (
    <AuthFrame foot={<Link to="/login" search={{ redirect }} className="auth-link">Voltar para entrar</Link>}>
      <MailCheck className="size-10 text-primary" />
      <h1 className="auth-title">Confira seu e-mail</h1>
      <p className="auth-sub">Enviamos um link para <strong>{f.email}</strong>. Toque nele para ativar sua conta.</p>
    </AuthFrame>
  );

  const next = () => { if (!ok) return; if (step < 3) setStep(step + 1); else void create(); };
  return (
    <AuthFrame foot={<>Já tem conta? <Link to="/login" search={{ redirect }} className="auth-link">Entrar</Link></>}>
      <div className="flow-progress"><span style={{ width: `${((step + 1) / 4) * 100}%` }} /></div>
      <p className="text-xs text-muted-foreground">{step + 1} de 4</p>
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); next(); }}>
        {step === 0 && <><h1 className="auth-title">Como podemos te chamar?</h1>
          <input className="flow-input" autoFocus placeholder="Seu nome" value={f.name} onChange={e => set("name", e.target.value)} aria-label="Nome" /></>}
        {step === 1 && <><h1 className="auth-title">Qual é o seu e-mail?</h1>
          <input className="flow-input" autoFocus type="email" autoComplete="email" placeholder="voce@email.com" value={f.email} onChange={e => set("email", e.target.value)} aria-label="E-mail" /></>}
        {step === 2 && <><h1 className="auth-title">Crie sua senha</h1>
          <label className="flow-label">Senha<input className="field" autoFocus type="password" autoComplete="new-password" value={f.password} onChange={e => set("password", e.target.value)} /></label>
          <label className="flow-label">Confirmar senha<input className="field" type="password" autoComplete="new-password" value={f.confirm} onChange={e => set("confirm", e.target.value)} /></label>
          <p className="text-sm text-muted-foreground">{f.password && f.password.length < 8 ? "Use pelo menos 8 caracteres." : f.confirm && f.confirm !== f.password ? "As senhas não são iguais." : "Mínimo de 8 caracteres."}</p></>}
        {step === 3 && <><h1 className="auth-title">Personalize seu perfil</h1>
          <label className="flow-label">Apelido (opcional)<input className="field" value={f.nickname} onChange={e => set("nickname", e.target.value)} placeholder={f.name.split(" ")[0]} /></label>
          <p className="flow-label">Cor de identificação</p>
          <div className="color-tiles">{colors.map(c => <button key={c.id} type="button" aria-pressed={f.color === c.id} className={`color-tile ${c.id} ${f.color === c.id ? "is-active" : ""}`} onClick={() => set("color", c.id)}><span className="swatch">{f.color === c.id && <Check className="size-4" />}</span>{c.label}</button>)}</div>
          <p className="text-sm text-muted-foreground">Você pode adicionar sua foto depois, no Perfil.</p></>}
        <div className="flex gap-2 mt-2">
          {step > 0 && <button type="button" className="btn-glass flex-1" onClick={() => setStep(step - 1)}>Voltar</button>}
          <button className="btn-primary flex-[2]" disabled={!ok || busy}>{step < 3 ? "Continuar" : busy ? "Criando…" : "Criar minha conta"}</button>
        </div>
      </form>
      {step === 0 && <><div className="auth-or"><span>ou</span></div><GoogleButton redirect={redirect} /></>}
    </AuthFrame>
  );
}
