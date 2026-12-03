import { signIn } from "./auth.js";
import { t } from "./i18n.js";

export const loginScreen = document.getElementById("loginScreen");
const mainView = document.getElementById("mainView");
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const errorEl = document.getElementById("loginError");
let busy = false;
let errorKey = null;

function setError(key) {
    errorKey = key;
    errorEl.hidden = !key;
    errorEl.textContent = key ? t(key) : "";
}

export function showLogin({ instant = false } = {}) {
    loginForm.reset();
    setError(null);
    mainView.inert = true;
    if (instant) {
        loginScreen.classList.add("instant", "active");
        void loginScreen.offsetWidth;
        requestAnimationFrame(() => loginScreen.classList.remove("instant"));
    } else {
        loginScreen.classList.add("active");
    }
}

export function hideLogin() {
    loginScreen.classList.remove("active");
    mainView.inert = false;
    loginForm.reset();
    setError(null);
    document.activeElement?.blur();
}

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;

    const identifier = loginForm.elements.identifier.value.trim();
    const password = loginForm.elements.password.value;
    if (!identifier || !password) return setError("loginEmpty");

    busy = true;
    setError(null);
    loginBtn.disabled = true;
    loginBtn.textContent = t("loggingIn");
    document.activeElement?.blur();

    const result = await signIn(identifier, password);

    busy = false;
    loginBtn.disabled = false;
    loginBtn.textContent = t("login");
    if (!result.ok) {
        setError(result.key);
        loginForm.elements.password.value = "";
    }
});

document.addEventListener("languagechange", () => {
    if (errorKey) setError(errorKey);
    if (!busy) loginBtn.textContent = t("login");
});
