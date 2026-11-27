import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Ticket, User, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/meta";
import { AuthFrame } from "@/components/quittou/Auth";
import { InvitePanel } from "@/components/quittou/InvitePanel";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: pageHead("Bem-vindo ao Quittou", "Configure seu espaço no Quittou."),
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.from("household_members").select("id").eq("user_id", context.user.id).eq("status", "active").limit(1);
    if (data?.length) throw redirect({ to: "/app", replace: true });
  },
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"pick" | "together" | "invited" | "invite">("pick");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async (name: string, then: "app" | "invite") => {
    setBusy(true);
    const { error } = await supabase.rpc("create_household", { _name: name });
    setBusy(false);
    if (error) { toast.error("Não foi possível criar o espaço."); return; }
    if (then === "app") navigate({ to: "/app", replace: true }); else setMode("invite");
  };
  const useCode = () => {
    const t = code.trim().split("/convite/").pop()?.replace(/[^\w]/g, "") ?? "";
    if (t) navigate({ to: "/convite/$token", params: { token: t } });
  };

  return (
    <AuthFrame>
      {mode === "pick" && <>
        <h1 className="auth-title">Bem-vindo ao Quittou</h1>
        <p className="auth-sub">Como você quer usar o Quittou?</p>
        <div className="grid gap-3">
          <button type="button" className="choice" disabled={busy} onClick={() => create("Meu espaço", "app")}><span className="cat-icon"><User className="size-5" /></span><span className="text-left"><strong className="block">Só para mim</strong><small className="text-muted-foreground">Você pode convidar alguém depois</small></span></button>
          <button type="button" className="choice" onClick={() => setMode("together")}><span className="cat-icon"><Users className="size-5" /></span><span className="text-left"><strong className="block">Com outra pessoa</strong><small className="text-muted-foreground">Os dois acompanham o mesmo espaço</small></span></button>
        </div>
      </>}
      {mode === "together" && <>
        <h1 className="auth-title">Com outra pessoa</h1>
        <div className="grid gap-3">
          <button type="button" className="btn-primary" disabled={busy} onClick={() => create("Nosso espaço", "invite")}>Criar nosso espaço</button>
          <button type="button" className="btn-glass inline-flex items-center justify-center gap-2" onClick={() => setMode("invited")}><Ticket className="size-4" />Já recebi um convite</button>
          <button type="button" className="auth-link text-sm" onClick={() => setMode("pick")}>Voltar</button>
        </div>
      </>}
      {mode === "invited" && <>
        <h1 className="auth-title">Entrar com convite</h1>
        <p className="auth-sub">Cole o link ou digite o código que você recebeu.</p>
        <form className="grid gap-3" onSubmit={e => { e.preventDefault(); useCode(); }}>
          <input className="field" autoFocus value={code} onChange={e => setCode(e.target.value)} placeholder="Link ou código" aria-label="Link ou código do convite" />
          <button className="btn-primary" disabled={!code.trim()}>Continuar</button>
          <button type="button" className="auth-link text-sm" onClick={() => setMode("together")}>Voltar</button>
        </form>
      </>}
      {mode === "invite" && <>
        <h1 className="auth-title">Seu espaço está pronto</h1>
        <InvitePanel />
        <Link to="/app" className="btn-glass text-center">Ir para o Quittou</Link>
      </>}
    </AuthFrame>
  );
}
