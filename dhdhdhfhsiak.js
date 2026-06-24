console.log("%c[DEBUG] Discord User Spoof - FluxDispatcher v6", "color: cyan; font-size: 14px; font-weight: bold");

let _mods = null;

// Capture modules
try {
    for (let i = 0; i < 8; i++) {
        try {
            _mods = webpackChunkdiscord_app.push([[Symbol()], {}, (r) => r.c]);
            if (_mods && Object.keys(_mods).length > 9000) {
                console.log(`%c[DEBUG] Modules captured! (${Object.keys(_mods).length})`, "color: lime");
                break;
            }
        } catch (e) {}
        await new Promise(r => setTimeout(r, 350));
    }
} catch (e) {
    console.error("[ERROR] Capture failed:", e);
}

const findByProps = (...props) => {
    if (!_mods) return null;
    for (let m of Object.values(_mods)) {
        try {
            if (!m?.exports) continue;

            // Direct
            if (props.every(p => m.exports?.[p] !== undefined)) return m.exports;
            
            // Default export
            if (m.exports?.default && props.every(p => m.exports.default?.[p] !== undefined)) return m.exports.default;

            // Nested
            for (let k in m.exports) {
                const exp = m.exports[k];
                if (exp && props.every(p => exp?.[p] !== undefined)) return exp;
            }
        } catch (err) {}
    }
    return null;
};

// Better Dispatcher detection
let Dispatcher = findByProps("dirtyDispatch") || 
                 findByProps("dispatch", "actionLogger") || 
                 findByProps("subscribe", "unsubscribe", "dispatch") ||
                 findByProps("_dispatch");

if (!Dispatcher) {
    console.error("[ERROR] Primary Dispatcher not found, doing broader search...");
    for (let m of Object.values(_mods)) {
        try {
            if (m?.exports?.default?.dirtyDispatch || 
                (m?.exports?.default?.dispatch && typeof m?.exports?.default?.dispatch === "function")) {
                Dispatcher = m.exports.default;
                console.log("[DEBUG] Found via broad search");
                break;
            }
        } catch (e) {}
    }
}

if (!Dispatcher || !Dispatcher.dispatch) {
    console.error("[ERROR] Could not find valid Dispatcher. Try reloading Discord fully.");
} else {
    console.log("%c[DEBUG] Valid Dispatcher found!", "color: lime; font-weight: bold");
    console.log("[DEBUG] Dispatcher keys:", Object.keys(Dispatcher).slice(0, 15));

    const spoofUser = (e) => {
        if (e.type === "CURRENT_USER_UPDATE" || e.type === "CONNECTION_OPEN") {
            console.log(`[DEBUG] Intercepted ${e.type}`);

            const UserStore = findByProps("getUser", "getCurrentUser") || findByProps("getUserStoreVersion");
            
            if (UserStore) {
                const base = UserStore.getUser?.("806443619351003166") || UserStore.getCurrentUser?.();
                if (base) {
                    e.user = Object.assign({}, base, {
                        email: "sex@gmail.com",
                        phone: "123456789",
                        verified: true,
                        email_verified: true,
                        phone_verified: true
                    });
                    console.log("%c[SUCCESS] User data spoofed!", "color: lime; font-weight: bold");
                }
            }
        }
    };

    // Try different hooking methods
    if (typeof Dispatcher.subscribe === "function") {
        Dispatcher.subscribe("CURRENT_USER_UPDATE", spoofUser);
        Dispatcher.subscribe("CONNECTION_OPEN", spoofUser);
        console.log("[DEBUG] Subscribed successfully");
    } else if (typeof Dispatcher.addListener === "function") {
        Dispatcher.addListener("CURRENT_USER_UPDATE", spoofUser);
        console.log("[DEBUG] Used addListener");
    } else {
        console.warn("[WARN] No subscribe/addListener found - trying direct override");
    }

    // Trigger
    setTimeout(() => {
        try {
            Dispatcher.dispatch({type: "CURRENT_USER_UPDATE"});
            console.log("[DEBUG] Update dispatched");
        } catch (err) {
            console.error("[ERROR] Dispatch failed:", err);
        }
    }, 1000);
}
