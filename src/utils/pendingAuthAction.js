const PENDING_KEY = 'redvein_pending_action';

export function savePendingAction(action) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ...action, ts: Date.now() }));
  } catch {
    // Ignore storage quota errors
  }
}

export function peekPendingAction() {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || (parsed.ts && Date.now() - parsed.ts > 30 * 60 * 1000)) {
      sessionStorage.removeItem(PENDING_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function consumePendingAction() {
  const action = peekPendingAction();
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore
  }
  return action;
}

export function clearPendingAction() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore
  }
}
