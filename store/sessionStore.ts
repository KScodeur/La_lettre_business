import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { User } from "../types";

interface SessionState {
  user: User | null;
  setUser: (user: User | null) => void;
}

const noopStorage: Storage = {
  length: 0,
  clear: () => {},
  getItem: () => null,
  key: () => null,
  removeItem: () => {},
  setItem: () => {},
};

const getStorage = () => {
  if (typeof window === "undefined") {
    return noopStorage;
  }
  return window.sessionStorage;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
    }),
    {
      name: "llb-session",
      storage: createJSONStorage(() => getStorage()),
    },
  ),
);
