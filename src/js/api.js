import { API_BASE, CROSS_ORIGIN, ENDPOINTS, NATIVE_API_BASE } from "./config.js";
import { getUser } from "./session.js";

export class ApiError extends Error {
    constructor(status, data) {
        super(`HTTP ${status}`);
        this.status = status;
        this.data = data;
    }
}

let nativeHttp;
let nativeHttpChecked = false;

async function getNativeHttp() {
    if (nativeHttpChecked) return nativeHttp;
    nativeHttpChecked = true;
    try {
        const core = await import("@capacitor/core");
        if (core.Capacitor?.isNativePlatform?.() && core.CapacitorHttp) nativeHttp = core.CapacitorHttp;
    } catch { nativeHttp = null; }
    return nativeHttp;
}

export async function api(path, { method = "GET", body, csrf, signal } = {}) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (method !== "GET") {
        const token = csrf ?? getUser()?.csrf;
        if (token) headers["X-Geezbook-CSRF"] = token;
    }

    let res;
    try {
        const http = await getNativeHttp();
        if (http) {
            if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
            const native = await http.request({
                url: NATIVE_API_BASE + path,
                method,
                headers,
                data: body,
                responseType: "json",
            });
            res = { ok: native.status >= 200 && native.status < 300, status: native.status, data: native.data };
        } else {
            const browserRes = await fetch(API_BASE + path, {
                method,
                headers,
                body: body !== undefined ? JSON.stringify(body) : undefined,
                credentials: CROSS_ORIGIN ? "include" : "same-origin",
                cache: "no-store",
                signal,
            });
            let data = null;
            try { data = await browserRes.json(); } catch {}
            res = { ok: browserRes.ok, status: browserRes.status, data };
        }
    } catch (err) {
        if (err.name === "AbortError") throw err;
        throw new ApiError(0, null);
    }

    const data = res.data;

    if (!res.ok) {
        if (res.status === 401 && path !== ENDPOINTS.login && getUser()) {
            document.dispatchEvent(new CustomEvent("auth:expired"));
        }
        throw new ApiError(res.status, data);
    }
    return data;
}
