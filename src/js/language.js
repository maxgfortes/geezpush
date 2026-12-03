import { LANGS } from "./translations.js";
import { getLanguage, setLanguage } from "./i18n.js";

const sheet = document.getElementById("languageSheet");
const list = document.getElementById("languageList");
const loginScreen = document.getElementById("loginScreen");
const mainView = document.getElementById("mainView");

let trigger = null;
let prevInert = null;

function render() {
    list.replaceChildren(
        ...LANGS.map(({ code, name, tag }) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "sheet-item";
            btn.dataset.lang = code;
            btn.lang = tag;
            btn.textContent = name;
            btn.setAttribute("role", "radio");
            btn.setAttribute("aria-checked", String(code === getLanguage()));
            return btn;
        })
    );
}

function openSheet(from) {
    trigger = from;
    render();
    prevInert = { login: loginScreen.inert, main: mainView.inert };
    loginScreen.inert = true;
    mainView.inert = true;
    sheet.classList.add("active");
    sheet.setAttribute("aria-hidden", "false");
    list.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true });
    list.querySelector('[aria-checked="true"]')?.scrollIntoView({ block: "center" });
}

function closeSheet() {
    sheet.classList.remove("active");
    sheet.setAttribute("aria-hidden", "true");
    loginScreen.inert = prevInert.login;
    mainView.inert = prevInert.main;
    trigger?.focus?.({ preventScroll: true });
}

document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-open-language]");
    if (opener) return openSheet(opener);

    if (!sheet.classList.contains("active")) return;

    const item = e.target.closest(".sheet-item");
    if (item) {
        setLanguage(item.dataset.lang);
        return closeSheet();
    }
    if (e.target.closest("[data-close-sheet]")) closeSheet();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sheet.classList.contains("active")) closeSheet();
});