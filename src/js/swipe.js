const REVEAL = 80;

export function enableSwipe(container, scroller) {
    let row = null, item = null, startX = 0, startY = 0, base = 0;
    let decided = false, dragging = false, offset = 0, open = null;

    const move = (el, x, animate) => {
        el.style.transition = animate ? "" : "none";
        el.style.transform = x ? `translateX(${x}px)` : "";
    };
    const itemOf = (r) => r.querySelector(".notification-item");

    function close(r) {
        if (!r) return;
        move(itemOf(r), 0, true);
        r.classList.remove("open");
        if (open === r) open = null;
    }

    function openRow(r) {
        move(itemOf(r), -REVEAL, true);
        r.classList.add("open");
        open = r;
    }

    container.addEventListener("pointerdown", (e) => {
        if (open && !open.isConnected) open = null;
        if (e.target.closest(".swipe-delete")) return;
        const r = e.target.closest(".swipe-row");
        if (open && open !== r) close(open);
        if (!r) return;
        row = r;
        item = itemOf(r);
        startX = e.clientX;
        startY = e.clientY;
        base = r === open ? -REVEAL : 0;
        decided = false;
        dragging = false;
    });

    container.addEventListener("pointermove", (e) => {
        if (!row) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!decided) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            decided = true;
            dragging = Math.abs(dx) > Math.abs(dy);
            if (!dragging) { row = null; return; }
            try { item.setPointerCapture(e.pointerId); } catch {}
        }
        let x = base + dx;
        if (x > 0) x = 0;
        if (x < -REVEAL) x = -REVEAL + (x + REVEAL) * 0.25;
        offset = x;
        move(item, x, false);
    });

    const end = () => {
        if (!row) return;
        const r = row;
        row = null;
        if (dragging) (offset < -REVEAL / 2 ? openRow : close)(r);
        else if (r === open) close(r);
        dragging = false;
    };

    container.addEventListener("pointerup", end);
    container.addEventListener("pointercancel", end);
    scroller.addEventListener("scroll", () => { if (open) close(open); }, { passive: true });
}
