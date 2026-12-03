import { api, ApiError } from "./api.js";
import { API_BASE, CROSS_ORIGIN, ENDPOINTS, POLL_MS, CACHE_LIMIT } from "./config.js";
import { getUser } from "./session.js";
import { loadNotifications, saveNotifications, loadDeleted, saveDeleted, clearNotifications } from "./store.js";
import { parseTime, groupInfo, itemTime } from "./dates.js";
import { getLanguage, t } from "./i18n.js";
import { setAvatar } from "./avatar.js";
import { enableSwipe } from "./swipe.js";
import { impact } from "./haptics.js";

const mainView = document.getElementById("mainView");
const screen = document.getElementById("notificationsScreen");
const scroller = document.getElementById("notificationsList");
const feedEl = document.getElementById("notificationsFeed");
const loadingEl = document.getElementById("loadingState");
const emptyEl = document.getElementById("emptyState");
const emptyText = document.getElementById("emptyText");
const errorEl = document.getElementById("errorState");
const offlineEl = document.getElementById("offlineBanner");
const filterBtns = document.querySelectorAll(".switch-btn");

const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';

let items = [];
let deleted = new Set();
const fresh = new Set();
let filter = "all";
let status = "loading";
let offline = false;
let started = false;
let refreshing = false;
let lastSig = "";
let markTimer = null;
let pollTimer = null;
let debounceTimer = null;
let stream = null;

const parser = new DOMParser();
const plain = (s) => parser.parseFromString(String(s ?? ""), "text/html").body.textContent.trim();

function normalize(raw) {
    if (!raw || raw.id == null) return null;
    const date = parseTime(raw.time ?? raw.created_at);
    return {
        id: String(raw.id),
        text: plain(raw.text ?? raw.message),
        actor: plain(raw.actor_name ?? raw.actor_username ?? ""),
        avatar: raw.actor_avatar || "",
        read: !!raw.read,
        ts: date ? date.getTime() : null,
        rawTime: date ? null : raw.time ?? null,
    };
}

const sortItems = (list) => list.sort((a, b) => (b.ts ?? -1) - (a.ts ?? -1));
const isUnread = (i) => !i.read || fresh.has(i.id);
const persist = () => saveNotifications(items.slice(0, CACHE_LIMIT));

const visibleItems = () =>
    items.filter((i) => !deleted.has(i.id)).filter((i) => filter === "all" || isUnread(i));

function updateBadge() {
    const n = items.filter((i) => !i.read && !deleted.has(i.id)).length;
    try {
        (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch?.(() => {});
    } catch {}
}

function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
}

function buildRow(i, now) {
    const row = el("div", "swipe-row");
    row.dataset.id = i.id;

    const del = el("button", "swipe-delete");
    del.type = "button";
    del.tabIndex = -1;
    del.setAttribute("aria-label", t("remove"));
    del.innerHTML = TRASH;

    const item = el("article", "notification-item" + (isUnread(i) ? " unread" : ""));
    const pfpArea = el("div", "notification-pfp-area");
    const img = new Image();
    img.className = "pfp";
    img.width = img.height = 50;
    img.alt = "";
    img.loading = "lazy";
    setAvatar(img, i.avatar);
    pfpArea.append(img);

    const body = el("div", "notification-body");
    const p = el("p", "notification-text");
    if (i.actor && i.text.startsWith(i.actor)) p.append(el("span", "actor", i.actor), i.text.slice(i.actor.length));
    else p.textContent = i.text;

    const time = el("span", "time");
    if (i.ts) {
        time.dataset.ts = i.ts;
        time.textContent = itemTime(new Date(i.ts), now);
    } else if (i.rawTime) {
        time.textContent = String(i.rawTime);
    }

    body.append(p, time);
    item.append(pfpArea, body);
    row.append(del, item);
    return row;
}

function updateTimes() {
    const now = new Date();
    feedEl.querySelectorAll(".time[data-ts]").forEach((n) => {
        n.textContent = itemTime(new Date(Number(n.dataset.ts)), now);
    });
}

function render() {
    const list = visibleItems();

    loadingEl.hidden = status !== "loading";
    errorEl.hidden = status !== "error";
    offlineEl.hidden = !(offline && status === "ready");
    emptyEl.hidden = !(status === "ready" && list.length === 0);
    if (!emptyEl.hidden) emptyText.textContent = t(filter === "new" ? "empty" : "emptyAll");

    if (status !== "ready") {
        feedEl.replaceChildren();
        lastSig = "";
        return;
    }

    const sig = [filter, getLanguage(), ...list.map((i) => i.id + (isUnread(i) ? "u" : ""))].join("|");
    if (sig === lastSig) return updateTimes();
    lastSig = sig;

    const now = new Date();
    const frag = document.createDocumentFragment();
    let group = null;
    let groupKey = null;

    for (const i of list) {
        const info = i.ts ? groupInfo(new Date(i.ts), now) : { key: "other", label: t("earlier") };
        if (info.key !== groupKey) {
            groupKey = info.key;
            group = el("section", "notifications-group");
            group.append(el("div", "notification-separator", info.label));
            frag.append(group);
        }
        group.append(buildRow(i, now));
    }
    feedEl.replaceChildren(frag);
}

async function refresh() {
    if (refreshing || !getUser()) return;
    refreshing = true;
    try {
        const data = await api(ENDPOINTS.notifications);
        const list = (Array.isArray(data?.notifications) ? data.notifications : []).map(normalize).filter(Boolean);
        list.forEach((i) => { if (!i.read) fresh.add(i.id); });
        items = sortItems(list).slice(0, CACHE_LIMIT);
        offline = false;
        status = "ready";
        persist();
    } catch (err) {
        if (err instanceof ApiError && err.status === 401) { refreshing = false; return; } // app.js volta ao login
        offline = true;
        status = items.length ? "ready" : "error";
    }
    refreshing = false;
    render();
    updateBadge();
    scheduleMarkRead();
}

const refreshSoon = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(refresh, 600);
};

const canMark = () =>
    !mainView.inert && document.visibilityState === "visible" && !screen.classList.contains("pushed");

function scheduleMarkRead() {
    clearTimeout(markTimer);
    if (!canMark() || !items.some((i) => !i.read)) return;
    markTimer = setTimeout(markRead, 1200);
}

async function markRead() {
    if (!canMark() || !items.some((i) => !i.read)) return;
    try {
        await api(ENDPOINTS.readAll, { method: "POST", body: {} });
        items.forEach((i) => { i.read = true; });
        persist();
        updateBadge();
    } catch {}
}

function startLive() {
    stopLive();
    try {
        stream = new EventSource(API_BASE + ENDPOINTS.stream, { withCredentials: CROSS_ORIGIN });
        stream.onmessage = refreshSoon;
        ["notification", "notifications", "live"].forEach((n) => stream.addEventListener(n, refreshSoon));
        stream.onerror = () => {
            if (stream && stream.readyState === 2) { stream.close(); stream = null; }
        };
    } catch { stream = null; }
    pollTimer = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, POLL_MS);
}

function stopLive() {
    clearInterval(pollTimer);
    clearTimeout(debounceTimer);
    stream?.close();
    stream = null;
    pollTimer = null;
}

export function start() {
    if (started) return;
    started = true;
    deleted = loadDeleted();
    items = sortItems(loadNotifications());
    status = items.length ? "ready" : "loading";
    offline = false;
    scroller.scrollTop = 0;
    render();
    updateBadge();
    refresh();
    startLive();
}

export function stop() {
    started = false;
    stopLive();
    clearTimeout(markTimer);
    items = [];
    fresh.clear();
    deleted = new Set();
    filter = "all";
    status = "loading";
    lastSig = "";
    filterBtns.forEach((b) => {
        const on = b.dataset.filter === "all";
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
    });
    feedEl.replaceChildren();
    try { navigator.clearAppBadge?.()?.catch?.(() => {}); } catch {}
}

export function clearCache() {
    clearNotifications();
}

filterBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
        filter = btn.dataset.filter;
        filterBtns.forEach((b) => {
            const on = b === btn;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", String(on));
        });
        impact("light");
        scroller.scrollTop = 0;
        render();
    })
);

feedEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".swipe-delete");
    if (!btn) return;
    const row = btn.closest(".swipe-row");
    deleted.add(row.dataset.id);
    impact("medium");
    saveDeleted(deleted);
    row.style.height = row.offsetHeight + "px";
    void row.offsetHeight;
    row.classList.add("removing");
    setTimeout(() => { lastSig = ""; render(); updateBadge(); }, 260);
});

document.getElementById("retryBtn").addEventListener("click", () => {
    status = "loading";
    render();
    refresh();
});

enableSwipe(feedEl, scroller);

document.addEventListener("languagechange", () => { lastSig = ""; if (started) render(); });
document.addEventListener("screens:changed", scheduleMarkRead);
window.addEventListener("online", () => { if (started) refresh(); });

document.addEventListener("visibilitychange", () => {
    if (!started) return;
    if (document.visibilityState === "hidden") {
        fresh.clear();
        return;
    }
    refresh();
    if (!pollTimer) startLive();
});
