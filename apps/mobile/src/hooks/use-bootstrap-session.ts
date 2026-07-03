import { useEffect } from "react";
import { useSessionStore } from "../store/session-store";

export function useBootstrapSession() {
  const setSession = useSessionStore((state) => state.setSession);

  useEffect(() => {
    setSession({
      id: "demo-user",
      name: "Demo Reader",
      email: "demo@bookshelve.app",
      accessToken: "replace-with-real-jwt-after-login"
    });
  }, [setSession]);
}
