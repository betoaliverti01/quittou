import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { initialsOf } from "@/lib/quittou";
import { AuthFrame } from "@/components/quittou/Auth";

export const Route = createFileRoute("/convite/$token")({
  head: () => ({ meta: [{ title: "Convite — Quittou" }, { name: "description", content: "Você foi convidado para organizar as contas no Quittou." }, { property: "og:title", content: "Convite — Quittou" }, { property: "og:description", content: "Você foi convidado para organizar as contas no Quittou." }, { name: "robots", content: "noindex" }] }),
  component: InvitePage,
});

type Preview = { inviter_name: string | null; inviter_color: string | null; status: string };

function InvitePage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const [prev, setPrev] = useState<Preview | null | "missing">(null);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const here = `/convite/${token}`;

  useEffect(() => {
    void supabase.rpc("invite_preview", { _token: token }).then(({ data }) => setPrev((data as Preview[] | null)?.[0] ?? "missing"));
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, [token]);

  const accept = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("accept_invite", { _token: token });
    setBusy(false);
    if (error) {
      const m = error.message;
      toast.error(m.includes("full") ? "Esse espaço já tem duas pessoas." : m.includes("already") ? "Você já tem contas em outro espaço. Saia dele antes de aceitar." : m.includes("expired") ? "Este convite expirou." : "Este convite não está mais válido.");
      return;
    }
    toast.success("Vocês estão conectados!");
    navigate({ to: "/app", replace: true });
  };

  if (prev === null) return <AuthFrame><p className="auth-sub">Carregando convite…</p></AuthFrame>;
  if (prev === "missing" || prev.status !== "pending") return (
    <AuthFrame foot={<Link to="/" className="auth-link">Conhecer o Quittou</Link>}>
      <h1 className="auth-title">{prev !== "missing" && prev.status === "expired" ? "Convite expirado" : "Convite indisponível"}</h1>
      <p className="auth-sub">Peça para quem convidou gerar um novo convite.</p>
    </AuthFrame>
  );
  const name = prev.inviter_name ?? "Alguém";
  return (
    <AuthFrame>
      <span className={`avatar avatar-xl ${prev.inviter_color ?? "avatar-a"} mx-auto`}>{initialsOf(name)}</span>
      <h1 className="auth-title text-center">{name} convidou você para organizar as contas no Quittou.</h1>
      {signedIn ? <button type="button" className="btn-primary" disabled={busy} onClick={accept}>{busy ? "Entrando…" : "Aceitar convite"}</button> : (
        <div className="grid gap-2">
          <Link to="/cadastro" search={{ redirect: here }} className="btn-primary text-center">Criar conta</Link>
          <Link to="/login" search={{ redirect: here }} className="btn-glass text-center">Entrar</Link>
        </div>
      )}
    </AuthFrame>
  );
}
