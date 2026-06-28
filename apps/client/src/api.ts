import type {
  ColonyStateDTO,
  EventLogDTO,
  ExpeditionDTO,
  SurfaceNodeDTO,
  UserDTO,
} from "shared";
import { config } from "./config";
import { session } from "./session";

interface AuthResponse {
  token: string;
  user: UserDTO;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (session.token) headers.Authorization = `Bearer ${session.token}`;

  const res = await fetch(`${config.apiBase}${path}`, { ...options, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new ApiError(data.error ?? `Fel ${res.status}`, res.status);
  }
  return data as T;
}

export const api = {
  register(username: string, email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    });
  },

  login(identifier: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });
  },

  me(): Promise<{ user: UserDTO; colony: unknown }> {
    return request("/me");
  },

  getColony(): Promise<ColonyStateDTO> {
    return request<ColonyStateDTO>("/colony");
  },

  createColony(name: string): Promise<ColonyStateDTO> {
    return request<ColonyStateDTO>("/colony", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  getEvents(limit = 50): Promise<{ events: EventLogDTO[] }> {
    return request(`/events?limit=${limit}`);
  },

  markEventsRead(ids?: string[]): Promise<{ ok: boolean }> {
    return request("/events/read", { method: "POST", body: JSON.stringify({ ids }) });
  },

  getSurface(): Promise<{ nodes: SurfaceNodeDTO[] }> {
    return request("/surface");
  },

  getExpeditions(): Promise<{ expeditions: ExpeditionDTO[] }> {
    return request("/expeditions");
  },
};
