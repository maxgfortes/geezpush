import { getUser } from "./session.js";

const key = (name) => {
    const u = getUser();
    return u ? `geezbook:${name}:${u.id}` : null;
};

function read(name, fallback) {
    try {
        const k = key(name);
        return k ? JSON.parse(localStorage.getItem(k)) ?? fallback : fallback;
    } catch { return fallback; }
}

function write(name, value) {
    try {
        const k = key(name);
        if (k) localStorage.setItem(k, JSON.stringify(value));
    } catch {}
}

export const loadNotifications = () => read("notifs", []);
export const saveNotifications = (list) => write("notifs", list);
export const loadDeleted = () => new Set(read("deleted", []));
export const saveDeleted = (set) => write("deleted", [...set].slice(-500));

export function clearNotifications() {
    try {
        const k = key("notifs");
        if (k) localStorage.removeItem(k);
    } catch {}
}
