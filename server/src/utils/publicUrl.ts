import { config } from "../config.js";

const normalizeRawOrigin = (raw: string) => {
  const value = raw.includes(",") ? raw.split(",")[0].trim() : raw.trim();
  return value.replace(/\/+$/, "");
};

export const resolvePublicBaseUrl = () => {
  const fallback = config.PUBLIC_ASSET_BASE_URL ?? config.CORS_ORIGIN;
  if (!fallback) {
    return "";
  }
  return normalizeRawOrigin(fallback);
};

export const buildPublicUrl = (path: string) => {
  const base = resolvePublicBaseUrl();
  if (!base) {
    return path;
  }
  const trimmedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${trimmedPath}`;
};
