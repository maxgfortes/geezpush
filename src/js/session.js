const KEY = "geezbook:user";
let user = null;

try { user = JSON.parse(localStorage.getItem(KEY)); } catch {}

export const getUser = () => user;

export function setUser(u) {
    user = {
        id: u.id,
        name: u.name || u.username || "",
        username: u.username || "",
        avatar: u.avatar || "",
        csrf: u.csrf || "",
    };
    try { localStorage.setItem(KEY, JSON.stringify(user)); } catch {}
}

export function clearUser() {
    user = null;
    try { localStorage.removeItem(KEY); } catch {}
}
