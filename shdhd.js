console.log("%c[DEBUG] Discord User Spoof v3 - Looking for Dispatcher...", "color: orange; font-weight: bold");

let _mods = null;

async function captureModules() {
    return new Promise(resolve => {
        let attempts = 0;
        const maxAttempts = 40;
        const interval = setInterval(() => {
            attempts++;
            try {
                if (window.webpackChunkdiscord_app) {
                    webpackChunkdiscord_app.push([
                        [Symbol()],
                        {},
                        r => { _mods = r.c; }
                    ]);
                    webpackChunkdiscord_app.pop();

                    if (_mods && Object.keys(_mods).length > 2000) {
                        console.log(`%c[DEBUG] Modules captured! (${Object.keys(_mods).length} modules)`, "color: lime");
                        clearInterval(interval);
                        resolve(true);
                    }
                }
            } catch (e) {}
            
            if (attempts >= maxAttempts) {
                clearInterval(interval);
                resolve(false);
            }
        }, 250);
    });
}

const findByProps = (...props) => {
    if (!_mods) return null;
    console.log(`[DEBUG] Searching for props: ${props.join(", ")}`);

    for (let m of Object.values(_mods)) {
        try {
            if (!m?.exports) continue;

            // Direct match
            if (props.every(p => m.exports?.[p] !== undefined)) {
                console.log(`[DEBUG] ✓ Direct match found for ${props}`);
                return m.exports;
            }

            // Default export (very common now)
            if (m.exports?.default && props.every(p => m.exports.default?.[p] !== undefined)) {
                console.log(`[DEBUG] ✓ Default export match for ${props}`);
                return m.exports.default;
            }

            // Nested Z / exports pattern
            for (let key in m.exports) {
                const exp = m.exports[key];
                if (exp && props.every(p => exp?.[p] !== undefined)) {
                    console.log(`[DEBUG] ✓ Nested match in ${key} for ${props}`);
                    return exp;
                }
            }
        } catch (e) {}
    }
    console.warn(`[WARN] Not found: ${props.join(", ")}`);
    return null;
};

// Main
(async () => {
    const loaded = await captureModules();
    if (!loaded) {
        console.error("[ERROR] Could not capture modules. Try again after full reload.");
        return;
    }

    // Try multiple common Dispatcher patterns
    let Dispatcher = findByProps("dirtyDispatch") || 
                     findByProps("dispatch", "subscribe") ||
                     findByProps("dispatch", "isDispatching") ||
                     findByProps("_dispatch");

    if (!Dispatcher) {
        console.error("[ERROR] Dispatcher still not found. Trying broader search...");
        // Broader fallback
        for (let m of Object.values(_mods)) {
            if (m?.exports?.default?.dispatch && m?.exports?.default?.subscribe) {
                Dispatcher = m.exports.default;
                console.log("[DEBUG] Found Dispatcher via broad search");
                break;
            }
        }
    }

    if (!Dispatcher) {
        console.error("[ERROR] Dispatcher module not found. Discord may have changed structure again.");
        return;
    }

    console.log("%c[DEBUG] Dispatcher found successfully!", "color: lime; font-weight: bold");

    // Add interceptor
    try {
        if (typeof Dispatcher.addInterceptor === "function") {
            Dispatcher.addInterceptor(e => {
                console.log(`[INTERCEPT] Event: ${e.type}`);
                if (e.type === "CURRENT_USER_UPDATE" || e.type === "CONNECTION_OPEN") {
                    const UserStore = findByProps("getUser", "getCurrentUser") || findByProps("getUserStoreVersion");
                    
                    if (UserStore) {
                        const baseUser = UserStore.getUser?.("806443619351003166") || UserStore.getCurrentUser?.();
                        if (baseUser) {
                            e.user = Object.assign({}, baseUser, {
                                email: "sex@gmail.com",
                                phone: "123456789",
                                verified: true,
                                email_verified: true
                            });
                            console.log("%c[SUCCESS] User spoofed!", "color: lime; font-weight: bold");
                        }
                    }
                }
            });
            console.log("[DEBUG] Interceptor added");
        } else {
            console.warn("[WARN] addInterceptor not available on Dispatcher");
        }

        // Trigger
        setTimeout(() => {
            Dispatcher.dispatch({ type: "CURRENT_USER_UPDATE" });
            console.log("[DEBUG] CURRENT_USER_UPDATE dispatched");
        }, 1000);

    } catch (err) {
        console.error("[ERROR] Failed to hook:", err);
    }
})();
