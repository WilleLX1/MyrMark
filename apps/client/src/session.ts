import type { ColonyDTO, UserDTO } from "shared";

const TOKEN_KEY = "myrmark.token";

export interface Session {
  token: string;
  user: UserDTO | null;
  colony: ColonyDTO | null;
}

export const session: Session = {
  token: localStorage.getItem(TOKEN_KEY) ?? "",
  user: null,
  colony: null,
};

export function setToken(token: string): void {
  session.token = token;
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearSession(): void {
  session.token = "";
  session.user = null;
  session.colony = null;
  localStorage.removeItem(TOKEN_KEY);
}

export function hasToken(): boolean {
  return Boolean(session.token);
}
