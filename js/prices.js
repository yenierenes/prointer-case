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

    // lock numeral widths so counting does not jiggle the layout
    var bigs = el.querySelectorAll(".pi-prices__big[data-count]");
    function lock() {
      Array.prototype.forEach.call(bigs, function (b) {
        var t = b.textContent; b.style.minWidth = ""; b.textContent = b.getAttribute("data-count");
        b.style.minWidth = (b.getBoundingClientRect().width / parseFloat(getComputedStyle(b).fontSize)) + "em";
        b.textContent = t;
      });
    }
    lock();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lock);

    if (SHOT || RM || !("IntersectionObserver" in window)) return;

    el.classList.add("pi-prices--armed");
    var lis = el.querySelectorAll(".pi-prices__item");
    Array.prototype.forEach.call(bigs, function (b) { b.textContent = "0"; });
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var li = e.target; li.classList.add("is-in");
        var b = li.querySelector(".pi-prices__big[data-count]");
        if (b) countUp(b, +b.getAttribute("data-count"), parseInt(getComputedStyle(li).getPropertyValue("--d"), 10) || 0);
      });
    }, { threshold: 0.3, rootMargin: "0px 0px -8% 0px" });
    Array.prototype.forEach.call(lis, function (li) { io.observe(li); });
  }

  function countUp(b, to, delay) {
    var dur = 1300, t0 = 0;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      b.textContent = String(Math.round(to * e));
      if (k < 1) requestAnimationFrame(step);
    }
    setTimeout(function () { requestAnimationFrame(step); }, delay + 150);
  }

  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-pi="prices"]'), init); }
  window.PiPrices = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
