import { Browser } from "@capacitor/browser";
import { App } from "@capacitor/app";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const isNativePlatform = (): boolean => {
  if (typeof window === "undefined") return false;
  return Boolean(
    window.location.protocol === "capacitor:" ||
    window.location.protocol === "file:" ||
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })?.Capacitor?.isNativePlatform?.()
  );
};

export async function signInWithGoogle(redirectPath?: string) {
  if (redirectPath && redirectPath !== "/app") {
    try {
      sessionStorage.setItem("quittou-after-login", redirectPath);
    } catch {
      // Ignora erro de storage
    }
  }

  if (isNativePlatform()) {
    // Fluxo nativo no Android com Chrome Custom Tabs e Deep Link de retorno
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: "com.quittou.app://auth/callback",
        skipBrowserRedirect: true,
      },
    });

    if (error) throw error;

    if (data?.url) {
      await Browser.open({ url: data.url, windowName: "_self" });
    }
    return { data, error: null };
  } else {
    // Fluxo web padrão para Vercel
    return lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/login`,
    });
  }
}

export function setupAppUrlListener(onAuthSuccess: () => void) {
  if (!isNativePlatform()) return () => {};

  const handleUrl = async (urlStr: string) => {
    if (!urlStr || !urlStr.includes("auth/callback")) return;

    try {
      await Browser.close();
    } catch {
      // Browser pode já ter fechado
    }

    try {
      // 1. Extração por fragmento hash (#access_token=...&refresh_token=...)
      let hash = "";
      if (urlStr.includes("#")) {
        hash = urlStr.split("#")[1] ?? "";
      }

      if (hash) {
        const params = new URLSearchParams(hash);
        const access_token = params.get("access_token");
        const refresh_token = params.get("refresh_token");

        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (!error) {
            onAuthSuccess();
            return;
          }
        }
      }

      // 2. Extração por query param PKCE (?code=...)
      if (urlStr.includes("?")) {
        const query = urlStr.split("?")[1]?.split("#")[0] ?? "";
        const searchParams = new URLSearchParams(query);
        const code = searchParams.get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error) {
            onAuthSuccess();
            return;
          }
        }
      }
    } catch (err) {
      console.error("[OAuth] Erro ao processar retorno do Deep Link:", err);
    }
  };

  const listenerPromise = App.addListener("appUrlOpen", (event) => {
    void handleUrl(event.url);
  });

  return () => {
    void listenerPromise.then((handle) => handle.remove());
  };
}
