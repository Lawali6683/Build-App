(function () {
  var CFG = __CONFIG__;
  var B = CFG.base, P = CFG.paths, U = CFG.update;

  function platform() {
    var c = window.Capacitor;
    if (c && typeof c.getPlatform === "function") {
      var p = c.getPlatform();
      if (p === "android") return "apk";
      if (p === "ios") return "ipa";
    }
    if (location.protocol === "app:" || /Electron/i.test(navigator.userAgent)) return "exe";
    return "";
  }

  var PLAT = platform();

  function fix(u) {
    try {
      var r = new URL(u, location.href);
      if (r.origin === location.origin && P.some(function (p) { return r.pathname.indexOf(p) === 0; })) return B + r.pathname + r.search + r.hash;
    } catch (e) {}
    return u;
  }

  var f = window.fetch.bind(window);
  window.fetch = function (i, o) {
    if (typeof i === "string" || i instanceof URL) {
      var s = String(i), n = fix(s);
      if (n !== s) o = Object.assign({ cache: "no-store" }, o || {});
      return f(n, o);
    }
    if (i && i.url) {
      var m = fix(i.url);
      if (m !== i.url) return f(new Request(m, i), Object.assign({ cache: "no-store" }, o || {}));
    }
    return f(i, o);
  };

  var x = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    var a = [].slice.call(arguments);
    a[1] = fix(String(u));
    return x.apply(this, a);
  };

  function freshStart() {
    if (!U) return;
    try {
      var k = "idt_build_version";
      if (localStorage.getItem(k) === String(U.version)) return;
      localStorage.setItem(k, String(U.version));
      if (window.caches && caches.keys) caches.keys().then(function (ks) { ks.forEach(function (n) { caches.delete(n); }); });
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); });
      }
    } catch (e) {}
  }

  function banner(version) {
    try { if (sessionStorage.getItem("idt_upd_" + version)) return; } catch (e) {}
    if (document.getElementById("idt-update")) return;
    var d = document.createElement("div");
    d.id = "idt-update";
    d.setAttribute("style", "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483647;background:#101434;color:#fff;border-radius:12px;padding:12px 14px;font:600 14px system-ui,sans-serif;display:flex;gap:12px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.35)");
    var t = document.createElement("span");
    t.style.flex = "1";
    t.textContent = "A new version is available";
    var a = document.createElement("a");
    a.href = U.link + "&p=" + PLAT;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Update";
    a.setAttribute("style", "background:#ffb400;color:#101434;padding:8px 12px;border-radius:8px;text-decoration:none");
    var c = document.createElement("button");
    c.textContent = "\u00d7";
    c.setAttribute("aria-label", "Close");
    c.setAttribute("style", "background:none;border:0;color:#fff;font-size:20px");
    c.onclick = function () {
      try { sessionStorage.setItem("idt_upd_" + version, "1"); } catch (e) {}
      d.remove();
    };
    d.appendChild(t);
    d.appendChild(a);
    d.appendChild(c);
    document.body.appendChild(d);
  }

  function check() {
    if (!U || !PLAT || !navigator.onLine) return;
    f(U.url + "/rest/v1/rpc/get_app", {
      method: "POST",
      cache: "no-store",
      headers: { apikey: U.key, "content-type": "application/json" },
      body: JSON.stringify({ p_share: U.share }),
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var a = Array.isArray(d) ? d[0] : d;
        if (!a || !a.files || !a.files[PLAT]) return;
        var v = Number(a.version);
        if (v > Number(U.version)) banner(v);
      })
      .catch(function () {});
  }

  function keyboard() {
    var vv = window.visualViewport;
    var st = document.createElement("style");
    st.textContent = "html{scroll-padding-bottom:calc(var(--idt-kb,0px) + 24px)}body{padding-bottom:var(--idt-kb,0px)!important;transition:padding-bottom .15s}";
    document.head.appendChild(st);

    function apply() {
      if (!vv) return;
      var kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty("--idt-kb", kb > 80 ? kb + "px" : "0px");
    }

    function reveal() {
      var e = document.activeElement;
      if (!e || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !e.isContentEditable) return;
      setTimeout(function () {
        try { e.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (err) {}
      }, 320);
    }

    if (vv) {
      vv.addEventListener("resize", function () { apply(); reveal(); });
      vv.addEventListener("scroll", apply);
    }
    document.addEventListener("focusin", reveal);
    document.addEventListener("focusout", function () {
      setTimeout(function () {
        if (!document.activeElement || document.activeElement === document.body) document.documentElement.style.setProperty("--idt-kb", "0px");
      }, 100);
    });
  }

  function ready() {
    freshStart();
    keyboard();
    check();
    document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
