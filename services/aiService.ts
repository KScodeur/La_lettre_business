import { GeneratedVariant } from "../types";
import { apiService } from "./apiService";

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

const API_BASE = resolveApiBase();

export const aiService = {
  generateVariants: async (sector: string, department: string): Promise<GeneratedVariant[]> => {
    const csrf = await apiService.auth.csrf();
    const response = await fetch(`${API_BASE}/ai/generate`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrf.csrfToken,
      },
      body: JSON.stringify({ sector, department }),
    });

    if (!response.ok) {
      throw new Error("AI generation failed");
    }

    return response.json() as Promise<GeneratedVariant[]>;
  },
};
