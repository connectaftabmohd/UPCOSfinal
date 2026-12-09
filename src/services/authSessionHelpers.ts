import { UserProfile } from '../types';

export const STORAGE_KEY_USER = 'up_portal_current_user';

let inMemoryAuthToken: string | null = null;

export function getInMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setInMemoryAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getStoredCurrentUser(): UserProfile | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_USER);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function isAdminSessionUser(user?: UserProfile | null): boolean {
  const u = user || getStoredCurrentUser();
  if (!u) return false;
  return Boolean(u.isAdmin && u.role === 'admin' && getInMemoryAuthToken());
}
