
import {
  Ad,
  PromoCode,
  Pack,
  User,
  NewsletterJobInfo,
  NewsletterTemplate,
  NewsletterAnalyticsStats,
  AdPerformanceStats,
} from "../types";

const resolveApiBase = () => {
  const envBase = import.meta.env.VITE_API_BASE_URL;
  // Si envBase est explicitement défini (même vide), l'utiliser
  if (envBase !== undefined) {
    return envBase; // Sera "" si vide, ce qui utilise le domaine actuel
  }
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";
    if (isLocalhost) {
      return "http://localhost:4000";
    }
  }
  // En production, utilise une URL relative (vide) = domaine actuel
  return "";
};

export const API_BASE = resolveApiBase();

export const resolveAssetUrl = (url?: string) => {
  if (!url) return url;
  if (url.startsWith("/uploads/")) return `${API_BASE}${url}`;
  return url;
};

const DEFAULT_FETCH_TIMEOUT_MS = 30_000;
const MAX_CSRF_ATTEMPTS = 2;
const MAX_REFRESH_ATTEMPTS = 1;

type RequestControlOptions = {
  allowRefresh?: boolean;
  allowCsrfRetry?: boolean;
  csrfAttempts?: number;
  refreshAttempts?: number;
  timeoutMs?: number;
};

const fetchWithTimeout = async (
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = DEFAULT_FETCH_TIMEOUT_MS,
) => {
  const controller = new AbortController();
  const { signal, ...restInit } = init;
  let cleanupSignal: (() => void) | undefined;

  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      const onAbort = () => controller.abort();
      signal.addEventListener("abort", onAbort);
      cleanupSignal = () => signal.removeEventListener("abort", onAbort);
    }
  }

  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, { ...restInit, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`Requête vers ${input} annulée après ${timeoutMs}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    cleanupSignal?.();
  }
};
let csrfToken: string | null = null;

const fetchCsrfToken = async (timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) => {
  if (csrfToken) return csrfToken;
  const response = await fetchWithTimeout(
    `${API_BASE}/auth/csrf`,
    { credentials: "include" },
    timeoutMs,
  );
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
  {
    allowRefresh = true,
    allowCsrfRetry = true,
    csrfAttempts = 0,
    refreshAttempts = 0,
    timeoutMs = DEFAULT_FETCH_TIMEOUT_MS,
  }: RequestControlOptions = {},
): Promise<T> => {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const method = (options.method ?? "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && path !== "/auth/csrf") {
    const token = await fetchCsrfToken(timeoutMs);
    if (token) {
      headers.set("X-CSRF-Token", token);
    }
  }

  const response = await fetchWithTimeout(
    `${API_BASE}${path}`,
    {
      ...options,
      headers,
      credentials: "include",
    },
    timeoutMs,
  );

  if (response.status === 401) {
    if (
      allowRefresh &&
      refreshAttempts < MAX_REFRESH_ATTEMPTS &&
      !path.startsWith("/auth/")
    ) {
      const refreshResponse = await fetchWithTimeout(
        `${API_BASE}/auth/refresh`,
        { method: "POST", credentials: "include" },
        timeoutMs,
      );
      if (!refreshResponse.ok) {
        throw new Error("Session refresh failed");
      }
      return request<T>(path, options, {
        allowRefresh: false,
        allowCsrfRetry,
        csrfAttempts,
        refreshAttempts: refreshAttempts + 1,
        timeoutMs,
      });
    }
    throw new Error("Session expirée, veuillez vous reconnecter");
  }

  if (response.status === 403 && allowCsrfRetry) {
    if (csrfAttempts >= MAX_CSRF_ATTEMPTS) {
      throw new Error("Jeton CSRF invalide après plusieurs tentatives");
    }
    csrfToken = null;
    await fetchCsrfToken(timeoutMs);
    return request<T>(path, options, {
      allowRefresh,
      allowCsrfRetry,
      csrfAttempts: csrfAttempts + 1,
      refreshAttempts,
      timeoutMs,
    });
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

const download = async (
  path: string,
  allowRefresh = true,
  refreshAttempts = 0,
  timeoutMs = DEFAULT_FETCH_TIMEOUT_MS,
): Promise<Blob> => {
  const response = await fetchWithTimeout(
    `${API_BASE}${path}`,
    {
      credentials: "include",
    },
    timeoutMs,
  );

  if (response.status === 401) {
    if (
      allowRefresh &&
      refreshAttempts < MAX_REFRESH_ATTEMPTS &&
      !path.startsWith("/auth/")
    ) {
      const refreshResponse = await fetchWithTimeout(
        `${API_BASE}/auth/refresh`,
        { method: "POST", credentials: "include" },
        timeoutMs,
      );
      if (!refreshResponse.ok) {
        throw new Error("Session refresh failed");
      }
      return download(path, false, refreshAttempts + 1, timeoutMs);
    }
    throw new Error("Session expirée, veuillez vous reconnecter");
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Request failed (${response.status})`);
  }

  return response.blob();
};

type AdminAdUpdatePayload = Partial<{
  title: string;
  body: string;
  department: string;
  sector: string;
  country: string;
  ctaText: string;
  targetUrl: string;
  imageUrl: string;
  price: number;
  startDate: string;
  endDate: string;
  isPremium: boolean;
}>;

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
    listUsers: () => request<User[]>("/admin/users"),
    listAds: (status?: string) =>
      request<any[]>(`/admin/ads${status ? `?status=${encodeURIComponent(status)}` : ""}`),
    updateAdStatus: (id: string, status: string) =>
      request(`/admin/ads/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    updateAd: (id: string, payload: AdminAdUpdatePayload) =>
      request<Ad>(`/admin/ads/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    requestAdEdit: (id: string, message: string) =>
      request<{ message: string }>(`/admin/ads/${id}/request-edit`, {
        method: "POST",
        body: JSON.stringify({ message }),
      }),
    updateUser: (id: string, payload: Partial<User>) =>
      request<User>(`/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    addUserCredits: (id: string, amount: number) =>
      request<User>(`/admin/users/${id}/credits`, {
        method: "PATCH",
        body: JSON.stringify({ amount }),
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
    adStats: (id: string) => request<AdPerformanceStats>(`/analytics/ads/${id}`),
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
