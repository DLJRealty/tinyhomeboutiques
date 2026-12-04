/* tinyhomeboutiques.com - GA4 CTA click events + ?r= tag passthrough. CTO 2026-12-04 (CEO order, Lenny DIRECT-STATUS).
   TRACKING ONLY: no visible change. Fires GA4 event "cta_click" {cta_type: book|search, cta_text, link_url, r_tag}.
   ?r=<tag> (e.g. r=wp-unitW) is kept for the tab (sessionStorage) and attached to every GA4 event on every page,
   and to same-site links at click time. LIMIT: Hospitable's widget loader forwards only utm_* params, so r does not
   reach Hospitable or the booking.hospitable.com checkout; the Reserve button inside the Hospitable iframe is
   cross-origin and cannot be seen from here. */
(function () {
  try {
    var KEY = "thb_r";
    var q = new URLSearchParams(location.search);
    var r = (q.get("r") || "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, 60);
    if (r) { try { sessionStorage.setItem(KEY, r); } catch (e) {} }
    else { try { r = sessionStorage.getItem(KEY) || ""; } catch (e) { r = ""; } }
    function g() { if (typeof window.gtag === "function") window.gtag.apply(null, arguments); }
    if (r) g("set", { r_tag: r });

    function classify(el, inWidget) {
      var t = (el.innerText || el.textContent || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
      var h = el.getAttribute && (el.getAttribute("href") || "") || "";
      if (inWidget && /^search$/i.test(t)) return ["search", t, ""];
      if (/(^|\/)search\/?(\?|$)/.test(h) || /check availability|search/i.test(t)) return ["search", t, h];
      if (/book|reserve/i.test(t) || /#book-direct|booking\.hospitable\.com/.test(h)) return ["book", t, h];
      if (inWidget && el.tagName === "A" && h) return ["book", t || "search result", h];   // a result card -> unit page
      return null;
    }

    document.addEventListener("click", function (ev) {
      try {
        var path = ev.composedPath ? ev.composedPath() : [ev.target];
        var inWidget = path.some(function (n) { return n && n.tagName === "HOSPITABLE-DIRECT-MPS"; });
        var el = null;
        for (var i = 0; i < path.length; i++) {
          var n = path[i];
          if (n && n.tagName && (n.tagName === "A" || n.tagName === "BUTTON")) { el = n; break; }
        }
        if (!el) return;
        var c = classify(el, inWidget);
        if (c) {
          g("event", "cta_click", { cta_type: c[0], cta_text: c[1].slice(0, 80), link_url: (c[2] || "").slice(0, 200),
                                    page_path: location.pathname, r_tag: r || "(none)", transport_type: "beacon" });
        }
        // r passthrough on same-site links (href rewritten at click time only; nothing on screen changes)
        if (r && el.tagName === "A" && el.href) {
          var u = new URL(el.href, location.href);
          if (u.host === location.host && !u.searchParams.has("r") && !(u.pathname === location.pathname && u.hash)) {
            u.searchParams.set("r", r); el.href = u.toString();
          }
        }
      } catch (e) { /* tracking must never break the page */ }
    }, true);
  } catch (e) {}
})();
