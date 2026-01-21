import { Ad, PromoCode, Pack, User } from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

const getToken = () => localStorage.getItem("auth_token");
const setToken = (token: string | null) => {
  if (token) {
    localStorage.setItem("auth_token", token);
  } else {
    localStorage.removeItem("auth_token");
  }
};

const request = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Request failed (${response.status})`);
  }

  if (response.status === 204) {
    return null as T;
  }

  return response.json() as Promise<T>;
};

export const apiService = {
  auth: {
    login: async (email: string, password: string) => {
      const data = await request<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      return data.user;
    },
    register: async (email: string, password: string, name: string) => {
      const data = await request<{ token: string; user: User }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, name }),
      });
      setToken(data.token);
      return data.user;
    },
    logout: async () => {
      await request<void>("/auth/logout", { method: "POST" });
      setToken(null);
    },
    refresh: async () => {
      const data = await request<{ token: string }>("/auth/refresh", { method: "POST" });
      setToken(data.token);
      return data.token;
    },
  },
  users: {
    getMe: () => request<User>("/users/me"),
    updateMe: (payload: Partial<User>) =>
      request<User>("/users/me", { method: "PATCH", body: JSON.stringify(payload) }),
    list: () => request<User[]>("/admin/users"),
    updateStatus: (id: string, status: "ACTIVE" | "BANNED") =>
      request<User>(`/admin/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
  },
  ads: {
    list: () => request<Ad[]>("/ads"),
    create: (payload: Partial<Ad>) =>
      request<Ad>("/ads", { method: "POST", body: JSON.stringify(payload) }),
    update: (id: string, payload: Partial<Ad>) =>
      request<Ad>(`/ads/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    remove: (id: string) => request<void>(`/ads/${id}`, { method: "DELETE" }),
    upgradePremium: (id: string) => request<Ad>(`/ads/${id}/upgrade-premium`, { method: "POST" }),
  },
  packs: {
    list: () => request<(Pack & { features: { label: string }[] })[]>("/packs"),
  },
  promos: {
    verify: (code: string) =>
      request<PromoCode>("/promos/verify", { method: "POST", body: JSON.stringify({ code }) }),
    list: () => request<PromoCode[]>("/promos"),
    save: (payload: PromoCode) =>
      request<PromoCode>("/promos", { method: "POST", body: JSON.stringify(payload) }),
    update: (id: string, payload: Partial<PromoCode>) =>
      request<PromoCode>(`/promos/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    remove: (id: string) => request<void>(`/promos/${id}`, { method: "DELETE" }),
  },
  newsletters: {
    configs: () => request<any[]>("/newsletters/configs"),
    updateConfig: (id: string, payload: Record<string, unknown>) =>
      request(`/newsletters/configs/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    preview: (departmentCode: string, country: string) =>
      request("/newsletters/preview", {
        method: "POST",
        body: JSON.stringify({ departmentCode, country }),
      }),
    jobs: () => request<any[]>("/newsletters/jobs"),
  },
  affiliates: {
    list: () => request<any[]>("/affiliates"),
    save: (payload: Record<string, unknown>) =>
      request("/affiliates", { method: "POST", body: JSON.stringify(payload) }),
    update: (id: string, payload: Record<string, unknown>) =>
      request(`/affiliates/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    remove: (id: string) => request(`/affiliates/${id}`, { method: "DELETE" }),
  },
  analytics: {
    overview: () =>
      request<{
        adsCount: number;
        publishedCount: number;
        pendingCount: number;
        totalClicks: number;
        avgCtr: number;
      }>("/analytics/overview"),
    adStats: (id: string) => request(`/analytics/ads/${id}`),
  },
  checkout: {
    pack: (packId: string, promoCode?: string) =>
      request<{ checkoutUrl: string }>("/checkout/pack", {
        method: "POST",
        body: JSON.stringify({ packId, promoCode }),
      }),
    upsell: (adId: string) =>
      request<{ checkoutUrl: string }>("/checkout/upsell", {
        method: "POST",
        body: JSON.stringify({ adId }),
      }),
  },
};
