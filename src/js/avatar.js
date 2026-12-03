import { API_BASE } from "./config.js";

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><rect width="50" height="50" fill="#c9cfdb"/><circle cx="25" cy="19" r="9" fill="#fff"/><path d="M6 50c0-12 8-19 19-19s19 7 19 19z" fill="#fff"/></svg>';
export const FALLBACK_AVATAR = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

export function avatarUrl(src) {
    if (!src) return FALLBACK_AVATAR;
    try { return new URL(src, API_BASE || location.origin).href; } catch { return FALLBACK_AVATAR; }
}

export function setAvatar(img, src) {
    img.addEventListener("error", () => { img.src = FALLBACK_AVATAR; }, { once: true });
    img.src = avatarUrl(src);
}
