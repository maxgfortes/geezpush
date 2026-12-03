// Tradução da interface. Inglês é o padrão; a escolha fica salva no aparelho.
import { LANGS, STRINGS } from "./translations.js";

const STORAGE_KEY = "geezbook:lang";
let current = "en";

try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && STRINGS[saved]) current = saved;
} catch { /* storage indisponível: segue em inglês */ }

export const getLanguage = () => current;

export function t(key) {
    return STRINGS[current]?.[key] ?? STRINGS.en[key] ?? key;
}

export function applyTranslations() {
    const lang = LANGS.find((l) => l.code === current);
    document.documentElement.lang = lang.tag;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
        let text = t(el.dataset.i18n);
        if (el.dataset.n !== undefined) text = text.replace("{n}", el.dataset.n);
        el.textContent = text;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
        el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });
    document.querySelectorAll("[data-current-language]").forEach((el) => {
        el.textContent = lang.name;
    });
}

export function setLanguage(code) {
    if (!STRINGS[code]) return;
    current = code;
    try { localStorage.setItem(STORAGE_KEY, code); } catch { /* ignora */ }
    applyTranslations();
    document.dispatchEvent(new CustomEvent("languagechange"));
}

applyTranslations();
