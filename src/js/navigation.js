import { impact } from "./haptics.js";

const notificationsScreen = document.getElementById("notificationsScreen");
const stack = [notificationsScreen];

export function openScreen(id) {
    const target = document.getElementById(id);
    if (!target || stack.includes(target)) return;
    impact("light");
    stack.at(-1).classList.add("pushed");
    target.classList.add("active");
    stack.push(target);
    document.dispatchEvent(new CustomEvent("screens:changed"));
}

export function goBack() {
    if (stack.length < 2) return;
    const current = stack.pop();
    current.classList.remove("active");
    stack.at(-1).classList.remove("pushed");
    document.dispatchEvent(new CustomEvent("screens:changed"));
}

export function resetNavigation() {
    while (stack.length > 1) goBack();
}

document.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open]");
    if (openBtn) return openScreen(openBtn.dataset.open);
    if (e.target.closest("[data-back]")) goBack();
});
