import type {
  AuthUser,
  ChangePasswordInput,
  Chant,
  CreateChantInput,
  LoginResponse,
  MediaFolder,
  MediaUploadResponse,
  SiteSettings,
  UpdateChantInput,
} from "@civilion/shared";
import { getServerApiUrl, PUBLIC_API_URL } from "./defaults";

const SESSION_STORAGE_KEY = "civilion_admin_session_v2";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface StoredSession {
  access_token: string;
  user: AuthUser;
}

export function getStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (typeof parsed.access_token === "string" && parsed.user?.email) {
      return parsed as StoredSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredSession | null): void {
  if (typeof window === "undefined") return;
  if (session) {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  {
    baseUrl = PUBLIC_API_URL,
    token,
    next,
  }: { baseUrl?: string; token?: string | null; next?: { revalidate?: number } } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (!isFormData && options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    ...(next ? { next } : {}),
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : null) || `Request gagal (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export interface PublicContentPayload {
  settings: SiteSettings | null;
  chants: Chant[];
  apiError: boolean;
}

export async function fetchPublicContentServer(): Promise<PublicContentPayload> {
  const baseUrl = getServerApiUrl();
  try {
    const [settings, chants] = await Promise.all([
      apiFetch<SiteSettings>(
        "/api/settings",
        { method: "GET" },
        { baseUrl, next: { revalidate: 60 } },
      ),
      apiFetch<Chant[]>("/api/chants", { method: "GET" }, { baseUrl, next: { revalidate: 60 } }),
    ]);
    return {
      settings,
      chants: Array.isArray(chants) ? chants : [],
      apiError: false,
    };
  } catch (err) {
    console.warn(
      "[Civilion SSR] Public API fetch failed:",
      err instanceof Error ? err.message : err,
    );
    return { settings: null, chants: [], apiError: true };
  }
}

export async function fetchPublicChantsClient(): Promise<Chant[]> {
  return apiFetch<Chant[]>("/api/chants", { method: "GET", cache: "no-store" });
}

export async function signInAdmin(email: string, password: string): Promise<LoginResponse> {
  const data = await apiFetch<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  saveStoredSession({ access_token: data.access_token, user: data.user });
  return data;
}

export async function verifyAdminSession(token: string): Promise<{ user: AuthUser }> {
  return apiFetch<{ user: AuthUser }>(
    "/api/auth/me",
    { method: "GET", cache: "no-store" },
    { token },
  );
}

export async function changeAdminPassword(
  token: string,
  payload: ChangePasswordInput,
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(
    "/api/auth/change-password",
    { method: "POST", body: JSON.stringify(payload) },
    { token },
  );
}

export async function listAdminChants(token: string): Promise<Chant[]> {
  return apiFetch<Chant[]>("/api/chants", { method: "GET", cache: "no-store" }, { token });
}

export async function createAdminChant(token: string, input: CreateChantInput): Promise<Chant> {
  return apiFetch<Chant>("/api/chants", { method: "POST", body: JSON.stringify(input) }, { token });
}

export async function updateAdminChant(
  token: string,
  id: string,
  input: UpdateChantInput,
): Promise<Chant> {
  return apiFetch<Chant>(
    `/api/chants/${encodeURIComponent(id)}`,
    { method: "PUT", body: JSON.stringify(input) },
    { token },
  );
}

export async function deleteAdminChant(token: string, id: string): Promise<void> {
  await apiFetch(`/api/chants/${encodeURIComponent(id)}`, { method: "DELETE" }, { token });
}

export async function fetchAdminSettings(token: string): Promise<SiteSettings> {
  return apiFetch<SiteSettings>("/api/settings", { method: "GET", cache: "no-store" }, { token });
}

export async function saveAdminSettings(
  token: string,
  payload: SiteSettings,
): Promise<{ message: string; settings: SiteSettings }> {
  return apiFetch<{ message: string; settings: SiteSettings }>(
    "/api/settings",
    { method: "PUT", body: JSON.stringify(payload) },
    { token },
  );
}

export async function uploadAdminMedia(
  token: string,
  file: File,
  folder: MediaFolder,
): Promise<MediaUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<MediaUploadResponse>(
    `/api/media/upload?folder=${encodeURIComponent(folder)}`,
    { method: "POST", body: formData },
    { token },
  );
}

export async function deleteAdminMedia(token: string, relativePath: string): Promise<void> {
  await apiFetch(`/api/media/${relativePath}`, { method: "DELETE" }, { token });
}
