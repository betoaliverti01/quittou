import { createFileRoute, Outlet } from "@tanstack/react-router";
import { QuittouProvider } from "@/lib/quittou";
import { AppShell } from "@/components/quittou/AppShell";

export const Route = createFileRoute("/_authenticated/app")({
  component: AppLayout,
});

function AppLayout() {
  return (
    <QuittouProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </QuittouProvider>
  );
}
