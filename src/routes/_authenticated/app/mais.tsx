import { createFileRoute, redirect } from "@tanstack/react-router";

// Kept only for old links: everything that lived here is now inside the profile.
export const Route = createFileRoute("/_authenticated/app/mais")({
  beforeLoad: () => { throw redirect({ to: "/app/perfil", replace: true }); },
});
