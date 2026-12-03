import { api } from "./api.js";
import { ENDPOINTS, VAPID_PUBLIC_KEY } from "./config.js";
import { applyTranslations } from "./i18n.js";

const toggle = document.getElementById("pushToggle");
const hint = document.getElementById("pushHint");

const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

const blocked = () => supported && Notification.permission === "denied";
const canToggle = () => supported && !!VAPID_PUBLIC_KEY && !blocked();

function ready() {
    return Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, reject) => setTimeout(() => reject(new Error("sw timeout")), 4000)),
    ]);
}

async function currentSub() {
    if (!supported) return null;
    try { return await (await ready()).pushManager.getSubscription(); } catch { return null; }
}

function hintKey() {
    if (!supported) return ios && !standalone ? "pushInstall" : "pushUnavailable";
    if (!VAPID_PUBLIC_KEY) return "pushUnavailable";
    if (blocked()) return "pushBlocked";
    return null;
}

function showHint() {
    const key = hintKey();
    hint.hidden = !key;
    if (key) {
        hint.dataset.i18n = key;
        applyTranslations();
    }
}

function urlBase64ToUint8Array(base64) {
    const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(padded);
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const register = (sub) =>
    api(ENDPOINTS.pushSubscribe, { method: "POST", body: { subscription: sub.toJSON(), lang: "en" } });

async function enable() {
    if (!canToggle()) return false;
    if ((await Notification.requestPermission()) !== "granted") return false;
    let sub = null;
    try {
        const reg = await ready();
        sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
        await register(sub);
        return true;
    } catch {
        try { await sub?.unsubscribe(); } catch {}
        return false;
    }
}

async function disable() {
    const sub = await currentSub();
    if (!sub) return;
    const endpoint = sub.endpoint;
    try { await sub.unsubscribe(); } catch {}
    api(ENDPOINTS.pushUnsubscribe, { method: "POST", body: { endpoint } }).catch(() => {});
}

export async function unsubscribePush(csrf) {
    const sub = await currentSub();
    if (!sub) return;
    const endpoint = sub.endpoint;
    try { await sub.unsubscribe(); } catch {}
    api(ENDPOINTS.pushUnsubscribe, { method: "POST", body: { endpoint }, csrf }).catch(() => {});
}

export async function initPush() {
    const sub = await currentSub();
    toggle.checked = !!sub && supported && Notification.permission === "granted";
    toggle.disabled = !canToggle();
    showHint();
    if (sub && toggle.checked) register(sub).catch(() => {});
}

toggle.addEventListener("change", async () => {
    toggle.disabled = true;
    try {
        if (toggle.checked) toggle.checked = await enable();
        else await disable();
    } finally {
        toggle.disabled = !canToggle();
        showHint();
    }
});
