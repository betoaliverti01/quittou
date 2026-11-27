import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppBootScreen } from "@/components/quittou/BootScreen";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/login", search: { redirect: location.pathname } });
    return { user: data.user };
  },
  pendingMs: 0,
  pendingComponent: () => <AppBootScreen />,
  component: () => <Outlet />,
});
