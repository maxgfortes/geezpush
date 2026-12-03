import "./lock.js";
import "./i18n.js";
import { getUser, clearUser } from "./session.js";
import { showLogin, hideLogin } from "./login.js";
import { resetNavigation } from "./navigation.js";
import * as feed from "./notifications.js";
import { initPush } from "./push.js";
import { renderAccount } from "./account.js";
import { api } from "./api.js";
import { ENDPOINTS } from "./config.js";
import "./alert.js";
import "./language.js";

function enterApp(user) {
    renderAccount(user);
    hideLogin();
    feed.start();
    initPush();
}

function leaveApp() {
    if (!getUser()) return;
    feed.stop();
    feed.clearCache();
    clearUser();
    renderAccount(null);
    showLogin();
    setTimeout(resetNavigation, 400);
}

document.addEventListener("auth:login", () => enterApp(getUser()));
document.addEventListener("auth:logout", leaveApp);
document.addEventListener("auth:expired", leaveApp);

const user = getUser();
if (user) {
    enterApp(user);
    api(ENDPOINTS.summary).catch(() => {});
} else {
    showLogin({ instant: true });
}
document.documentElement.classList.remove("booting");

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
