let capacitorHaptics;
let capacitorHapticsLoaded = false;

async function loadCapacitorHaptics() {
    if (capacitorHapticsLoaded) return capacitorHaptics;
    capacitorHapticsLoaded = true;
    try {
        capacitorHaptics = await import("@capacitor/haptics");
    } catch {
        capacitorHaptics = null;
    }
    return capacitorHaptics;
}

export function impact(style = "light") {
    const duration = style === "heavy" ? 22 : style === "medium" ? 14 : 8;
    try {
        if (navigator.vibrate) navigator.vibrate(duration);
    } catch {}

    void loadCapacitorHaptics().then((mod) => {
        if (!mod?.Haptics) return;
        const impactStyle = style === "heavy"
            ? mod.ImpactStyle.Heavy
            : style === "medium"
                ? mod.ImpactStyle.Medium
                : mod.ImpactStyle.Light;
        return mod.Haptics.impact({ style: impactStyle });
    }).catch(() => {});
}
