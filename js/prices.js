/* Device: prices — the six impact numbers as hanging price tags. Fills every [data-pi="prices"].
   Reads fallback markup <ol><li><strong>value</strong><span>LABEL</span><em>note</em></li>…</ol> if present,
   otherwise renders from built-in data. Exposes only window.PiPrices.init(el). */
(function () {
  "use strict";
  var DATA = [
    ["6", "SURFACES, ONE CAMPAIGN", "Social, catalogs, screens, LED, standees and shelf tags"],
    ["7", "CAMPAIGNS IN 8 WEEKS", "From Oct 16 to Dec 6, 2026"],
    ["36+", "POSTS A MONTH, PER STORE", "Instagram, Nov 2026; Hautepierre posted 13 in July"],
    ["963", "PRODUCT IMAGES", "Prepared for the Pro-Inter Drive app we manage"],
    ["€0.03", "COST PER CLICK", "Meta traffic campaign, Hautepierre, Aug 2026"],
    ["2.3x", "BRANDED SEARCH GOAL", "1,386 conversions vs. 600 planned, Google Ads, Hautepierre, Nov 2026"]
  ];
  var qs = (function () { try { return new URLSearchParams(location.search); } catch (e) { return null; } })();
  var SHOT = !!(qs && qs.get("shot") === "1");
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function read(el) {
    var items = el.querySelectorAll("li");
    if (!items.length) return null;
    var out = [];
    Array.prototype.forEach.call(items, function (li) {
      var v = li.querySelector(".num, strong"), l = li.querySelector(".num-lab, span"), n = li.querySelector(".num-note, em");
      if (v && l) out.push([v.textContent.trim(), l.textContent.trim(), n ? n.textContent.trim() : ""]);
    });
    return out.length ? out : null;
  }

  // "€0.03" -> {pre:"€", int:"0", dec:".03", suf:""}
  function split(v) {
    var m = /^([^\d]*)(\d+)([.,]\d+)?(.*)$/.exec(v);
    if (!m) return { pre: "", int: v, dec: "", suf: "" };
    return { pre: m[1], int: m[2], dec: m[3] || "", suf: m[4] || "" };
  }

  function init(el) {
    if (!el || el.__piPrices) return;
    el.__piPrices = true;
    var data = read(el) || DATA;
    el.classList.add("pi-prices");

    var html = '<ol class="pi-prices__list">';
    data.forEach(function (d, i) {
      var p = split(d[0]);
      // "2.3x" → big "2.3" + raised "x"; "€0.03" → raised "€" + big "0" + low ".03" (reads left to right)
      var big = p.pre ? p.int : p.int + p.dec, low = p.pre ? p.dec : "", top = p.suf;
      var count = !p.pre && !p.dec ? p.int : "";
      html += '<li class="pi-prices__item" style="--d:' + (i % 3) * 110 + 'ms">' +
        '<div class="pi-prices__swing">' +
          '<span class="pi-prices__label">' + esc(d[1]) + "</span>" +
          '<strong class="pi-prices__value"><span class="pi-prices__sr">' + esc(d[0]) + "</span>" +
            '<span class="pi-prices__num" aria-hidden="true">' +
            (p.pre ? '<span class="pi-prices__side pi-prices__side--pre"><span class="pi-prices__unit">' + esc(p.pre) + "</span></span>" : "") +
            '<span class="pi-prices__big"' + (count ? ' data-count="' + count + '"' : "") + ">" + esc(big) + "</span>" +
            (top || low ? '<span class="pi-prices__side"><span class="pi-prices__unit">' + esc(top) + '</span><span class="pi-prices__dec">' + esc(low) + "</span></span>" : "") +
            "</span></strong>" +
        "</div>" +
        '<em class="pi-prices__note">' + esc(d[2]) + "</em></li>";
    });
    html += "</ol>";
    el.innerHTML = html;

    var bigs = el.querySelectorAll(".pi-prices__big[data-count]");
    if (SHOT || RM || !("IntersectionObserver" in window)) return;

    el.classList.add("pi-prices--armed");
    var lis = Array.prototype.slice.call(el.querySelectorAll(".pi-prices__item"));

    // ---- digit rollers: each digit is a vertical strip that rolls into place ----
    Array.prototype.forEach.call(bigs, function (b) {
      var s = b.getAttribute("data-count"), n = s.length, h = "";
      for (var i = 0; i < n; i++) {
        var cyc = n - i; // rightmost digit rolls the most
        var strip = "";
        for (var r = 0; r <= cyc; r++) for (var dgt = 0; dgt < 10; dgt++) strip += "<i>" + dgt + "</i>";
        h += '<span class="pi-prices__roll" data-to="' + (cyc * 10 + +s[i]) + '" style="--rd:' + (i * 90) + 'ms"><span class="pi-prices__ghostd">' + s[i] + '</span><span class="pi-prices__strip">' + strip + "</span></span>";
      }
      b.innerHTML = h;
    });

    // ---- spring pendulums: angle (deg) around the pin ----
    var tags = lis.map(function (li, i) {
      return { li: li, sw: li.querySelector(".pi-prices__swing"), a: li.offsetWidth > 300 && window.innerWidth <= 600 ? -7 : -13, w: 0, y: -18, vy: 0, on: false, delay: (i % 3) * 110, t0: 0 };
    });
    var K = 70, C = 7.5, KY = 140, CY = 22;
    var scrollV = 0, lastY = window.scrollY, lastT = 0, raf = 0, visible = false;

    function extVel() {
      var fx = window.PI_FX;
      if (fx && typeof fx.vel === "number" && isFinite(fx.vel)) return fx.vel;
      return scrollV;
    }
    function frame(now) {
      raf = 0;
      var dt = lastT ? Math.min(0.033, (now - lastT) / 1000) : 0.016; lastT = now;
      var y = window.scrollY, v = (y - lastY) / dt; lastY = y;
      scrollV += (v - scrollV) * 0.15;
      var target = clamp(-extVel() / 1000 * 1.1, -2.2, 2.2), busy = false;
      tags.forEach(function (t) {
        if (!t.on || now < t.t0) { if (t.on) busy = true; return; }
        var acc = -K * (t.a - target) - C * t.w;
        t.w += acc * dt; t.a += t.w * dt;
        var accy = -KY * t.y - CY * t.vy; t.vy += accy * dt; t.y += t.vy * dt;
        t.sw.style.transform = "translate3d(0," + t.y.toFixed(2) + "px,0) rotate(" + t.a.toFixed(3) + "deg)";
        if (Math.abs(t.a - target) > 0.02 || Math.abs(t.w) > 0.05 || Math.abs(t.y) > 0.05) busy = true;
      });
      if (busy || (visible && Math.abs(scrollV) > 20)) raf = requestAnimationFrame(frame); else lastT = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener("scroll", function () { if (visible) kick(); }, { passive: true });

    tags.forEach(function (t) {
      t.li.addEventListener("pointermove", function (e) {
        if (!t.on || e.pointerType === "touch") return;
        t.w += clamp((e.movementX || 0) * 3, -36, 36); kick();
      });
    });

    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) kick(); }, { threshold: 0 }).observe(el);

    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var li = e.target, t = tags[lis.indexOf(li)];
        li.classList.add("is-in");
        t.on = true; t.t0 = performance.now() + t.delay; kick();
        setTimeout(function () {
          Array.prototype.forEach.call(li.querySelectorAll(".pi-prices__roll"), function (r) {
            r.classList.add("is-rolling");
            r.querySelector(".pi-prices__strip").style.transform = "translate3d(0," + (-r.getAttribute("data-to") * 0.8) + "em,0)";
          });
        }, t.delay + 120);
      });
    }, { threshold: 0.3, rootMargin: "0px 0px -8% 0px" });
    lis.forEach(function (li) { io.observe(li); });
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-pi="prices"]'), init); }
  window.PiPrices = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
