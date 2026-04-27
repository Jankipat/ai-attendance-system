// Auth helpers — token stored in memory only (sessionStorage blocked in iframe)
let _token: string | null = null;
let _role: string | null = null;
let _user: any = null;

export function setToken(token: string, role: string, user?: any) {
  _token = token;
  _role = role;
  _user = user || null;
}

// Alias for Layout compatibility
export function setAuth(token: string, user: any) {
  setToken(token, user?.role || "student", user);
}

export function getToken(): string | null {
  return _token;
}

export function getRole(): string | null {
  return _role;
}

export function getUser(): any {
  return _user ? { ..._user, role: _role } : null;
}

export function clearToken() {
  _token = null;
  _role = null;
  _user = null;
}

// Alias
export const clearAuth = clearToken;

export function authHeaders() {
  return _token ? { Authorization: `Bearer ${_token}` } : {};
}
