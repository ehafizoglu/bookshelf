import { create } from "zustand";
import { setAccessToken } from "../api/client";

type SessionState = {
  accessToken?: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  setSession: (payload: SessionState["user"] & { accessToken: string }) => void;
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  accessToken: undefined,
  user: undefined,
  setSession: ({ accessToken, ...user }) => {
    setAccessToken(accessToken);
    set({ accessToken, user });
  },
  clearSession: () => {
    setAccessToken(undefined);
    set({ accessToken: undefined, user: undefined });
  }
}));
