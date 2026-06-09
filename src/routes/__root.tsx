import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { App as CapApp } from "@capacitor/app";
import { useNavigate, useRouterState } from "@tanstack/react-router";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "DropIt — Say a Lyric, Drop the Song" },
      { name: "description", content: "Say a lyric. The song drops instantly." },
      { name: "author", content: "RDAmusement" },
    ],
  }),
  component: Root,
});

function Root() {
  const navigate = useNavigate();
  const location = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const sub = CapApp.addListener("backButton", () => {
      if (location === "/") CapApp.exitApp();
      else navigate({ to: "/" });
    });
    return () => { sub.then((h) => h.remove()); };
  }, [location, navigate]);

  return <Outlet />;
}
