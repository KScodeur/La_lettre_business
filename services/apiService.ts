
import {
  Ad,
  PromoCode,
  Pack,
  User,
  NewsletterJobInfo,
  NewsletterTemplate,
  NewsletterAnalyticsStats,
} from "../types";

const resolveApiBase = () => {
  const envBase = import.meta.env.VITE_API_BASE_URL;
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";
    if (isLocalhost) {
      if (envBase && envBase.includes("localhost")) {
        return envBase;
      }
      return "http://localhost:4000";
    }
  }
  return envBase ?? "http://localhost:4000";
};

export const API_BASE = resolveApiBase();

export const resolveAssetUrl = (url?: string) => {
  if (!url) return url;
  if (url.startsWith("/uploads/")) return `${API_BASE}${url}`;
  return url;
};

let csrfToken: string | null = null;

const fetchCsrfToken = async () => {
  if (csrfToken) return csrfToken;
  const response = await fetch(`${API_BASE}/auth/csrf`, { credentials: "include" });
  if (!response.ok) {
    throw new Error("Failed to fetch CSRF token");
  }
  const data = (await response.json()) as { csrfToken?: string };
  csrfToken = data.csrfToken ?? null;
  return csrfToken;
};

const request = async <T>(
  path: string,
  options: RequestInit = {},
  allowRefresh = true,
  allowCsrfRetry = true,
): Promise<T> => {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const method = (options.method ?? "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && path !== "/auth/csrf") {
    const token = await fetchCsrfToken();
    if (token) {
      headers.set("X-CSRF-Token", token);
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (response.status === 401 && allowRefresh && !path.startsWith("/auth/")) {
    await fetch(`${API_BASE}/auth/refresh`, { method: "POST", credentials: "include" });
    return request<T>(path, options, false, allowCsrfRetry);
  }

  if (response.status === 403 && allowCsrfRetry) {
    csrfToken = null;
    await fetchCsrfToken();
    return request<T>(path, options, allowRefresh, false);
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const detail = errorBody.details?.error ? `: ${errorBody.details.error}` : "";
    throw new Error((errorBody.message || `Request failed (${response.status})`) + detail);
  }

  if (response.status === 204) {
    return null as T;
  }

  return response.json() as Promise<T>;
};

const download = async (path: string, allowRefresh = true): Promise<Blob> => {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
  });

  if (response.status === 401 && allowRefresh && !path.startsWith("/auth/")) {
    await fetch(`${API_BASE}/auth/refresh`, { method: "POST", credentials: "include" });
    return download(path, false);
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Request failed (${response.status})`);
  }

  return response.blob();
};

export const apiService = {
  auth: {
    login: async (email: string, password: string) => {
      const data = await request<{ user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      return data.user;
    },
    register: async (email: string, password: string, name: string) => {
      const data = await request<{ user: User }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, name }),
      });
      return data.user;
    },
    logout: async () => {
      await request<void>("/auth/logout", { method: "POST" });
      csrfToken = null;
    },
    refresh: async () => {
      await request<{ status: string }>("/auth/refresh", { method: "POST" });
    },
    requestReset: (email: string) =>
      request<{ status: string; token?: string }>("/auth/request-reset", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
    resetPassword: (token: string, password: string) =>
      request<{ status: string }>("/auth/reset", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      }),
    csrf: async () => {
      const data = await request<{ csrfToken: string }>("/auth/csrf");
      csrfToken = data.csrfToken;
      return data;
    },
  },
  users: {
    getMe: () => request<User>("/users/me"),
    updateMe: (payload: Partial<User>) =>
      request<User>("/users/me", { method: "PATCH", body: JSON.stringify(payload) }),
    transactions: () => request<any[]>("/users/me/transactions"),
    downloadInvoice: (id: string) => download(`/users/me/transactions/${id}/invoice`),
    list: () => request<User[]>("/admin/users"),
    updateStatus: (id: string, status: "ACTIVE" | "BANNED") =>
      request<User>(`/admin/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
  },
  admin: {
    listAds: (status?: string) =>
      request<any[]>(`/admin/ads${status ? `?status=${encodeURIComponent(status)}` : ""}`),
    updateAdStatus: (id: string, status: string) =>
      request(`/admin/ads/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    listTransactions: () => request<any[]>("/admin/transactions"),
    refundTransaction: (id: string) =>
      request(`/admin/transactions/${id}/refund`, { method: "PATCH" }),
    fillRate: (country?: string) =>
      request<any[]>(`/admin/fill-rate${country ? `?country=${encodeURIComponent(country)}` : ""}`),
    analytics: () =>
      request<{
        revenue: Array<{ name: string; value: number }>;
        adsDistribution: Array<{ name: string; value: number; color: string }>;
        sectorDistribution: Array<{ name: string; value: number; color: string }>;
      }>("/admin/analytics"),
    topClients: () => request<any[]>("/admin/top-clients"),
    inventory: (period?: "next_week" | "next_month", country?: string) =>
      request<any[]>(
        `/admin/inventory?period=${period || "next_week"}${country ? `&country=${encodeURIComponent(country)}` : ""}`
      ),
  },
  ads: {
    list: () => request<Ad[]>("/ads", { cache: "no-store" }),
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
    previewHtml: (departmentCode: string, country: string) =>
      request<{ html: string }>("/newsletters/preview-html", {
        method: "POST",
        body: JSON.stringify({ departmentCode, country }),
      }),
    send: (departmentCode: string, country: string) =>
      request("/newsletters/send", {
        method: "POST",
        body: JSON.stringify({ departmentCode, country }),
      }),
    jobs: () => request<NewsletterJobInfo[]>("/newsletters/jobs"),
    templates: {
      list: () => request<NewsletterTemplate[]>("/templates"),
      active: () => request<NewsletterTemplate | null>("/templates/active"),
      create: (payload: {
        name: string;
        slug: string;
        description?: string;
        html: string;
        text?: string;
        variables?: Record<string, unknown>;
      }) =>
        request<NewsletterTemplate>("/templates", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      update: (id: string, payload: {
        name: string;
        slug: string;
        description?: string;
        html: string;
        text?: string;
        variables?: Record<string, unknown>;
      }) =>
        request<NewsletterTemplate>(`/templates/${id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        }),
      activate: (id: string) =>
        request<NewsletterTemplate>(`/templates/${id}/activate`, {
          method: "POST",
        }),
    },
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
    newsletterStats: (jobId: string) => request<NewsletterAnalyticsStats>(`/analytics/newsletter/${jobId}`),
  },
  checkout: {
    pack: (packId: string, promoCode?: string, returnTo?: string) =>
      request<{ checkoutUrl: string }>("/checkout/pack", {
        method: "POST",
        body: JSON.stringify({ packId, promoCode, returnTo }),
      }),
    upsell: (adId: string) =>
      request<{ checkoutUrl: string }>("/checkout/upsell", {
        method: "POST",
        body: JSON.stringify({ adId }),
      }),
    confirm: (sessionId: string) =>
      request<{ status: string }>("/checkout/confirm", {
        method: "POST",
        body: JSON.stringify({ sessionId }),
      }),
  },
  uploads: {
    uploadDataUrl: (dataUrl: string, filename?: string) =>
      request<{ url: string }>("/uploads", {
        method: "POST",
        body: JSON.stringify({ dataUrl, filename }),
      }),
    presign: (filename: string, contentType: string) =>
      request<{ url: string; key: string }>("/uploads/presign", {
        method: "POST",
        body: JSON.stringify({ filename, contentType }),
      }),
  },
};
