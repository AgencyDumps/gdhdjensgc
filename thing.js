let _mods = webpackChunkdiscord_app.push([[Symbol()],{},r=>r.c]);
webpackChunkdiscord_app.pop();

let findByProps = (...props) => {
    for (let m of Object.values(_mods)) {
        try {
            if (!m.exports || m.exports === window) continue;
            if (props.every((x) => m.exports?.[x])) return m.exports;

            for (let ex in m.exports) {
                if (props.every((x) => m.exports?.[ex]?.[x]) && m.exports[ex][Symbol.toStringTag] !== 'IntlMessagesProxy') return m.exports[ex];
            }
        } catch {}
    }
}

findByProps("_dispatch").addInterceptor(e => {
  if (e.type === "CURRENT_USER_UPDATE" || e.type === "CONNECTION_OPEN")
    {
      e.user = Object.assign(findByProps("getUserStoreVersion").getUser("806443619351003166"), {email: "sex@gmail.com", phone: "123456789", verified: true});
    }
});
findByProps("_dispatch").dispatch({type: "CURRENT_USER_UPDATE"});
