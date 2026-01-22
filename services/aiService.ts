import { GeneratedVariant } from "../types";
import { apiService } from "./apiService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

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
