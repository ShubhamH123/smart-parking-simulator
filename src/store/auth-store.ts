// Auth store backed by Express + MongoDB (/api/auth/*) with JWT sessions.

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiRequest, ApiError, setStoredToken } from "@/lib/api";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: "user" | "admin";
  createdAt?: string;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (name: string, email: string, password: string, phone?: string) => Promise<AuthUser>;
  updateProfile: (name: string, phone: string) => Promise<AuthUser>;
  refreshMe: () => Promise<void>;
  signOut: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      signIn: async (email, password) => {
        const res = await apiRequest<AuthResponse>("/api/auth/login", {
          method: "POST",
          body: { email, password },
        });
        setStoredToken(res.token);
        set({ user: res.user, token: res.token });
        return res.user;
      },

      signUp: async (name, email, password, phone = "") => {
        const res = await apiRequest<AuthResponse>("/api/auth/signup", {
          method: "POST",
          body: { name, email, password, phone },
        });
        setStoredToken(res.token);
        set({ user: res.user, token: res.token });
        return res.user;
      },

      updateProfile: async (name, phone) => {
        const res = await apiRequest<{ user: AuthUser }>("/api/auth/profile", {
          method: "PATCH",
          body: { name, phone },
        });
        set({ user: res.user });
        return res.user;
      },

      refreshMe: async () => {
        if (!get().token) return;
        setStoredToken(get().token);
        try {
          const res = await apiRequest<{ user: AuthUser }>("/api/auth/me");
          set({ user: res.user });
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            setStoredToken(null);
            set({ user: null, token: null });
          }
        }
      },

      signOut: () => {
        setStoredToken(null);
        set({ user: null, token: null });
      },
    }),
    {
      name: "smart-parking-auth",
      onRehydrateStorage: () => (state) => {
        setStoredToken(state?.token ?? null);
      },
    },
  ),
);
