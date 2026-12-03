import { signOut } from "./auth.js";

const logoutAlert = document.getElementById("logoutAlert");
const logoutBtn = document.getElementById("logoutBtn");
const cancelBtn = document.getElementById("cancelLogoutBtn");
const confirmBtn = document.getElementById("confirmLogoutBtn");
const mainView = document.getElementById("mainView");

let lastFocus = null;

function hideAlert() {
    logoutAlert.classList.remove("active");
    logoutAlert.setAttribute("aria-hidden", "true");
}

function openAlert() {
    lastFocus = document.activeElement;
    mainView.inert = true;
    logoutAlert.classList.add("active");
    logoutAlert.setAttribute("aria-hidden", "false");
    cancelBtn.focus({ preventScroll: true });
}

function closeAlert() {
    hideAlert();
    mainView.inert = false;
    lastFocus?.focus?.({ preventScroll: true });
}

logoutBtn.addEventListener("click", openAlert);
cancelBtn.addEventListener("click", closeAlert);

confirmBtn.addEventListener("click", () => {
    hideAlert();
    signOut();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && logoutAlert.classList.contains("active")) closeAlert();
});
