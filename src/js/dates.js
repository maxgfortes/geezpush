import { LANGS } from "./translations.js";
import { getLanguage } from "./i18n.js";

const DAY = 864e5;

function locale() {
    const tag = LANGS.find((l) => l.code === getLanguage())?.tag || "en";
    return (tag === "en" ? "en-GB" : tag) + "-u-ca-gregory";
}

const cap = (s, loc) => s.charAt(0).toLocaleUpperCase(loc) + s.slice(1);
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function parseTime(v) {
    if (v == null || v === "") return null;
    if (typeof v === "number" || /^\d+$/.test(String(v))) {
        const n = Number(v);
        return new Date(n < 1e12 ? n * 1000 : n);
    }
    let s = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(s)) s = s.replace(" ", "T") + "Z";
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
}

export function groupInfo(date, now = new Date()) {
    const loc = locale();
    const diff = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const rtf = new Intl.RelativeTimeFormat(loc, { numeric: "auto" });

    let label;
    if (diff <= 0) label = cap(rtf.format(0, "day"), loc);
    else if (diff === 1) label = cap(rtf.format(-1, "day"), loc);
    else if (diff <= 6) label = cap(new Intl.DateTimeFormat(loc, { weekday: "long" }).format(date), loc);
    else {
        const sameYear = date.getFullYear() === now.getFullYear();
        label = new Intl.DateTimeFormat(loc, {
            day: "numeric",
            month: "long",
            ...(sameYear ? {} : { year: "numeric" }),
        }).format(date);
    }
    return { key: diff <= 0 ? "today" : key, label };
}

export function itemTime(date, now = new Date()) {
    const loc = locale();
    const rtf = new Intl.RelativeTimeFormat(loc, { numeric: "auto" });
    const sec = Math.max(0, Math.round((now - date) / 1000));
    if (sec < 60) return cap(rtf.format(0, "second"), loc);
    if (sec < 3600) return rtf.format(-Math.floor(sec / 60), "minute");
    if (sec < 86400) return rtf.format(-Math.floor(sec / 3600), "hour");
    return new Intl.DateTimeFormat(loc, { hour: "numeric", minute: "2-digit" }).format(date);
}
