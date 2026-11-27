import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/meta";
import { AuthFrame } from "@/components/quittou/Auth";

export const Route = createFileRoute("/reset-password")({
  head: pageHead("Nova senha", "Crie uma nova senha para sua conta Quittou."),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const ok = pw.length >= 8 && pw === confirm;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!ok) return;
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast.error("O link expirou. Peça um novo."); return; }
    toast.success("Senha atualizada");
    navigate({ to: "/app", replace: true });
  };
  return (
    <AuthFrame>
      <h1 className="auth-title">Criar nova senha</h1>
      <form className="grid gap-3" onSubmit={submit}>
        <label className="flow-label">Nova senha<input className="field" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
        <label className="flow-label">Confirmar senha<input className="field" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
        <button className="btn-primary" disabled={!ok}>Salvar nova senha</button>
      </form>
    </AuthFrame>
  );
}
