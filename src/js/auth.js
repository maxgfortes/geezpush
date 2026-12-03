import { api, ApiError } from "./api.js";
import { ENDPOINTS } from "./config.js";
import { getUser, setUser } from "./session.js";
import { unsubscribePush } from "./push.js";

const needsVerification = (d) =>
    /verify/i.test(JSON.stringify([d?.redirect, d?.code, d?.error])) || d?.user?.email_verified === false;

export async function signIn(identifier, password) {
    try {
        const data = await api(ENDPOINTS.login, {
            method: "POST",
            body: { email: identifier, username: identifier, password, remember: true },
        });
        if (!data?.user?.id) return { key: "loginFailed" };
        if (needsVerification(data)) return { key: "verifyEmail" };
        setUser(data.user);
        document.dispatchEvent(new CustomEvent("auth:login"));
        return { ok: true };
    } catch (err) {
        if (err instanceof ApiError) {
            if (err.status === 429) return { key: "loginTooMany" };
            if (err.status >= 400 && err.status < 500) {
                return { key: needsVerification(err.data) ? "verifyEmail" : "loginError" };
            }
        }
        return { key: "loginFailed" };
    }
}

export function signOut() {
    const csrf = getUser()?.csrf;
    api(ENDPOINTS.logout, { method: "POST", body: {} }).catch(() => {});
    unsubscribePush(csrf);
    document.dispatchEvent(new CustomEvent("auth:logout"));
}
