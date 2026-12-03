export const API_BASE = "";
export const CROSS_ORIGIN = false;
export const NATIVE_API_BASE = "https://geezbook.com";

export const ENDPOINTS = {
    login: "/api/login",
    logout: "/api/logout",
    summary: "/api/chrome-summary",
    notifications: "/api/notifications",
    readAll: "/api/notifications/read",
    stream: "/api/events-stream",
    me: null,
    pushSubscribe: "/api/push/subscribe",
    pushUnsubscribe: "/api/push/unsubscribe",
};

export const VAPID_PUBLIC_KEY = "";

export const POLL_MS = 30000;
export const CACHE_LIMIT = 100;
