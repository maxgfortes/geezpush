import { setAvatar } from "./avatar.js";

const pfp = document.getElementById("accPfp");
const name = document.getElementById("accName");

export function renderAccount(user) {
    if (!user) {
        name.textContent = "";
        pfp.removeAttribute("src");
        return;
    }
    name.textContent = user.name || user.username;
    setAvatar(pfp, user.avatar);
}
