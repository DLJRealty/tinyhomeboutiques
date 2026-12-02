/* thb-prices.js: live all-in price line on each unit page (Owner TG3516, 2026-12-01: "Make sure the prices are showing in our website").
   Reads the same public Hospitable widget API the booking widget uses (no login, CORS *). Shows the cheapest open
   2-night stay in the next 60 days as a fee-inclusive TOTAL (taxes + cleaning), never a bare nightly "from" price.
   Any failure = the line stays hidden; it never shows a stale or guessed number. */
(function () {
  var SITE = "a2b789b8-66d9-40e2-a0dd-e50f204684b7";
  var API = "https://api.hospitable.com/bookings/api/widget/properties/";
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function iso(d) { return d.toISOString().slice(0, 10); }
  function addDays(s, n) { var d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function label(a, b) {
    var x = new Date(a + "T12:00:00Z"), y = new Date(b + "T12:00:00Z");
    var m1 = MON[x.getUTCMonth()], m2 = MON[y.getUTCMonth()];
    return m1 + " " + x.getUTCDate() + "-" + (m1 === m2 ? "" : m2 + " ") + y.getUTCDate();
  }
  function quote(uuid, ci, co) {
    return fetch(API + uuid + "/quote", {
      method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ site_id: SITE, checkin: ci, checkout: co, num_guests: { adults: 2, children: 0, infants: 0, pets: 0 } })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.data && j.data.total ? j.data : null; });
  }
  function run(el) {
    var uuid = el.getAttribute("data-thb-uuid"); if (!uuid) return;
    var start = iso(new Date()), end = addDays(start, 60);
    fetch(API + uuid + "/calendar?start_date=" + start + "&end_date=" + end, { headers: { "Accept": "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cal) {
        if (!cal) return;
        var day = {}; Object.keys(cal).forEach(function (k) { day[k.slice(0, 10)] = cal[k]; });
        var c = [];
        Object.keys(day).sort().forEach(function (d) {
          if (d <= start) return;   // never quote tonight
          var a = day[d], b = day[addDays(d, 1)], o = day[addDays(d, 2)];
          if (a && b && a.available && b.available && a.checkin && a.min_stay <= 2 && (!o || o.checkout))
            c.push({ ci: d, co: addDays(d, 2), p: a.price + b.price });
        });
        c.sort(function (x, y) { return x.p - y.p || (x.ci < y.ci ? -1 : 1); });
        c = c.slice(0, 4);
        (function next(i) {
          if (i >= c.length) return;
          quote(uuid, c[i].ci, c[i].co).then(function (q) {
            if (!q) return next(i + 1);
            el.innerHTML = '<strong>Live price: 2 nights from ' + q.total.formatted_string + ' total</strong> (' +
              label(c[i].ci, c[i].co) + ', 2 guests), taxes and cleaning included, $0 booking fee. ' +
              '<span class="thb-live-price-sub">Pick your dates below for your exact total.</span>';
            el.hidden = false;
          }).catch(function () { next(i + 1); });
        })(0);
      }).catch(function () {});
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll("[data-thb-uuid]"), run); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
