const SESSION_LOGIN_KEY = "eterny_login_ts";
export const SESSION_MAX_DAYS = 30;
export const OAUTH_PENDING_KEY = "eterny_oauth_pending";

const canUseStorage = () => typeof window !== "undefined" && typeof localStorage !== "undefined";

export const recordSessionStart = (force = false) => {
  if (!canUseStorage()) return;

  const current = localStorage.getItem(SESSION_LOGIN_KEY);
  if (!current || force) {
    localStorage.setItem(SESSION_LOGIN_KEY, Date.now().toString());
  }
};

export const clearSessionStart = () => {
  if (!canUseStorage()) return;
  localStorage.removeItem(SESSION_LOGIN_KEY);
};

export const isSessionExpired = () => {
  if (!canUseStorage()) return false;

  const loginTs = localStorage.getItem(SESSION_LOGIN_KEY);
  if (!loginTs) return false;

  const parsed = Number(loginTs);
  if (!Number.isFinite(parsed)) {
    localStorage.removeItem(SESSION_LOGIN_KEY);
    return false;
  }

  const ageMs = Date.now() - parsed;
  return ageMs > SESSION_MAX_DAYS * 24 * 60 * 60 * 1000;
};