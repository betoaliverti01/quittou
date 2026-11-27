import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/meta";
import { AuthFrame } from "@/components/quittou/Auth";

export const Route = createFileRoute("/recuperar-senha")({
  head: pageHead("Recuperar senha", "Receba um link para criar uma nova senha no Quittou."),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) toast.error("Não foi possível enviar o link."); else setSent(true);
  };
  return (
    <AuthFrame foot={<Link to="/login" search={{ redirect: undefined }} className="auth-link">Voltar para entrar</Link>}>
      <h1 className="auth-title">Recuperar senha</h1>
      {sent ? <p className="auth-sub">Se houver uma conta com <strong>{email}</strong>, você vai receber um link para criar uma nova senha.</p> : <>
        <p className="auth-sub">Informe seu e-mail e enviaremos um link.</p>
        <form className="grid gap-3" onSubmit={submit}>
          <label className="flow-label">E-mail<input className="field" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
          <button className="btn-primary" disabled={busy}>Enviar link de recuperação</button>
        </form>
      </>}
    </AuthFrame>
  );
}
