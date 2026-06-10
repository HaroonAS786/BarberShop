import type { AvailabilitySlot, BarberSummary, BranchSummary, ServiceSummary } from "@barberbook/shared";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type ApiOptions = RequestInit & { auth?: boolean };

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) headers.set("Content-Type", "application/json");
  if (options.auth) {
    const token = typeof window === "undefined" ? null : localStorage.getItem("barberbook.accessToken");
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: options.cache ?? "no-store"
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message = error?.error?.message ?? error?.message ?? "Request failed";
    throw new Error(Array.isArray(message) ? message.join(", ") : message);
  }
  return response.json();
}

export async function safeApiFetch<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_URL}${path}`, { cache: "no-store" });
    if (!response.ok) return fallback;
    return response.json();
  } catch {
    return fallback;
  }
}

export const api = {
  services: (query = "") => safeApiFetch<ServiceSummary[]>(`/services${query}`, []),
  service: (id: string) => safeApiFetch<any>(`/services/${id}`, null),
  barbers: (query = "") => safeApiFetch<BarberSummary[]>(`/barbers${query}`, []),
  barber: (id: string) => safeApiFetch<any>(`/barbers/${id}`, null),
  branches: () => safeApiFetch<BranchSummary[]>("/branches", []),
  categories: () => safeApiFetch<any[]>("/service-categories", []),
  slots: (query: string) => apiFetch<AvailabilitySlot[]>(`/availability/slots?${query}`),
  login: (body: unknown) => apiFetch<any>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body: unknown) => apiFetch<any>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  createAppointment: (body: unknown) => apiFetch<any>("/appointments", { method: "POST", auth: true, body: JSON.stringify(body) }),
  createCheckout: (body: unknown) =>
    apiFetch<{ checkoutUrl: string; mock?: boolean }>("/payments/create-checkout-session", {
      method: "POST",
      auth: true,
      body: JSON.stringify(body)
    }),
  me: () => apiFetch<any>("/users/me", { auth: true }),
  myAppointments: () => apiFetch<any[]>("/appointments/my", { auth: true }),
  myPayments: () => apiFetch<any[]>("/payments/my", { auth: true }),
  notifications: () => apiFetch<any[]>("/notifications", { auth: true })
};
