import { useAppStore } from "../store/useAppStore";

/**
 * Configurable Next.js Backend URL.
 * Override via EXPO_PUBLIC_API_URL in .env when running local dev or custom deployment.
 */
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://khethisaathi.vercel.app"
).replace(/\/+$/, "");

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  isNetworkError?: boolean;
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<ApiResponse<T>> {
  const { timeoutMs = 10000, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const state = useAppStore.getState();
  const uid = state.user?.uid;
  const token = state.sessionToken;

  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;

  try {
    const response = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(uid ? { "x-khetisaathi-uid": uid } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
    clearTimeout(timer);

    const rawText = await response.text();
    let parsed: any = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      return {
        ok: false,
        status: response.status,
        error: `Unexpected server response (HTTP ${response.status})`,
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data: parsed,
        error: parsed?.error || parsed?.message || `HTTP ${response.status}`,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: parsed as T,
    };
  } catch (err: any) {
    clearTimeout(timer);
    const isAbort = err?.name === "AbortError";
    return {
      ok: false,
      status: 0,
      isNetworkError: true,
      error: isAbort ? "Request timed out" : err?.message || "Network unavailable",
    };
  }
}
