const READ_ALERTS_KEY = 'redvein_admin_read_alerts_v1';
export const ADMIN_ALERTS_EVENT = 'redvein-admin-alerts-updated';
export const ADMIN_ALERTS_REFRESH_EVENT = 'redvein-admin-alerts-refresh';

export function getAlertSignature(alert) {
  return `${alert?.id || 'alert'}::${alert?.title || ''}`;
}

export function getReadAlertMap() {
  try {
    const raw = localStorage.getItem(READ_ALERTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function isAlertRead(alert, readMap = getReadAlertMap()) {
  return Boolean(readMap[getAlertSignature(alert)]);
}

export function markAlertAsRead(alert) {
  try {
    const next = { ...getReadAlertMap(), [getAlertSignature(alert)]: Date.now() };
    localStorage.setItem(READ_ALERTS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(ADMIN_ALERTS_EVENT));
    return next;
  } catch {
    return {};
  }
}

export function markAllAlertsAsRead(alerts = []) {
  try {
    const next = { ...getReadAlertMap() };
    const now = Date.now();
    alerts.forEach((alert) => {
      next[getAlertSignature(alert)] = now;
    });
    localStorage.setItem(READ_ALERTS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(ADMIN_ALERTS_EVENT));
    return next;
  } catch {
    return {};
  }
}
