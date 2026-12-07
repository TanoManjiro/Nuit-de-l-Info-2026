import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { coffeeLoading } from "@/lib/coffee-loading";

export function NavigationLoading() {
  const router = useRouter();
  useEffect(() => {
    let token: symbol | undefined;
    const start = () => {
      if (!token) token = coffeeLoading.begin("Chargement de ta page…");
    };
    const finish = () => {
      if (!token) return;
      const current = token;
      token = undefined;
      const failed = router.state.matches.some((match) => match.status === "error" || match.status === "notFound");
      void coffeeLoading.end(current, !failed);
    };
    if (router.state.isLoading) start();
    const unsubscribeStart = router.subscribe("onBeforeNavigate", (event) => {
      if (event.pathChanged) start();
    });
    const unsubscribeEnd = router.subscribe("onResolved", finish);
    return () => {
      unsubscribeStart();
      unsubscribeEnd();
      if (token) void coffeeLoading.end(token, false);
      coffeeLoading.dispose();
    };
  }, [router]);
  return null;
}