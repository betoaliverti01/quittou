import { QueryClient } from "@tanstack/react-query";
import { createRouter, createHashHistory, createBrowserHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const isNative = typeof window !== "undefined" && (
    window.location.protocol === "capacitor:" ||
    window.location.protocol === "file:" ||
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })?.Capacitor?.isNativePlatform?.()) ||
    window.location.hostname === "localhost"
  );

  const router = createRouter({
    routeTree,
    history: isNative ? createHashHistory() : createBrowserHistory(),
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });

  return router;
};
