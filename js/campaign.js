/* Device: campaign — one large badge flips through the four campaign names; the shared parts stay still.
   Fills every [data-pi="campaign"]. Exposes only window.PiCampaign.init(el). */
(function () {
  "use strict";
  var DATA = [
    { name: "Les Offres Gagnantes", date: "20–23 June 2026", img: "pi_badge_1.webp" },
    { name: "Grande Rentrée Petits Prix!", date: "25 Aug–5 Sep 2026", img: "pi_badge_2.webp" },
    { name: "Du Bon au Bon Prix!", date: "Oct–Dec 2026", img: "pi_badge_3.webp" },
    { name: "Offre Flash", date: "1–6 Dec 2026", img: "pi_badge_4.webp" }
  ];
  var DUR = 2200;
  var qs = (function () { try { return new URLSearchParams(location.search); } catch (e) { return null; } })();
  var SHOT = !!(qs && qs.get("shot") === "1");
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  function h(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  function init(el) {
    if (!el || el.__piCampaign) return;
    el.__piCampaign = true;
    var base = el.getAttribute("data-img-base") || "img/";
    var uid = "pi-campaign-" + Math.random().toString(36).slice(2, 8);
    el.innerHTML = "";
    el.classList.add("pi-campaign");

    var head = h("div", "pi-campaign__head");
    head.appendChild(h("p", "pi-campaign__eyebrow", "One campaign system"));
    head.appendChild(h("h3", "pi-campaign__title", "The name <em>changes.</em> The look stays."));
    el.appendChild(head);

    var body = h("div", "pi-campaign__body");
    var stage = h("div", "pi-campaign__stage");
    stage.id = uid + "-stage";
    stage.setAttribute("role", "tabpanel");
    stage.setAttribute("aria-live", "polite");
    var badges = DATA.map(function (d, i) {
      var f = h("figure", "pi-campaign__badge");
      var img = new Image(520, 520);
      img.src = base + d.img; img.alt = d.name + " campaign badge, " + d.date; img.decoding = "async";
      if (i > 0) img.loading = "eager";
      f.appendChild(img); stage.appendChild(f); return f;
    });
    var count = h("p", "pi-campaign__count"); count.setAttribute("aria-hidden", "true");
    stage.appendChild(count);
    body.appendChild(stage);

    var shared = h("div", "pi-campaign__shared");
    shared.appendChild(h("p", "pi-campaign__shared-h", "What every offer shares"));
    var parts = h("ul", "pi-campaign__parts");
    [["date", "Date band", 750, 160, "Date band: DU 26 AU 29 NOVEMBRE"],
     ["price", "Price box", 330, 222, "Red price box: les 5 kg à 25,99 €"],
     ["origin", "Origin tag", 400, 160, "Origin tag: Origine Pays-Bas"]].forEach(function (p) {
      var li = h("li", "pi-campaign__part pi-campaign__part--" + p[0]);
      var fig = h("figure", ""); fig.style.margin = "0";
      var img = new Image(p[2], p[3]); img.src = base + "pi_part_" + p[0] + ".webp"; img.alt = p[4]; img.decoding = "async";
      fig.appendChild(img); fig.appendChild(h("figcaption", "", p[1]));
      li.appendChild(fig); parts.appendChild(li);
    });
    shared.appendChild(parts);
    body.appendChild(shared);
    el.appendChild(body);

    var tabs = h("div", "pi-campaign__tabs");
    tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Campaign names");
    var tabBtns = DATA.map(function (d, i) {
      var b = h("button", "pi-campaign__tab", '<span class="pi-campaign__tab-name"></span><span class="pi-campaign__tab-date"></span>');
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", stage.id);
      b.firstChild.textContent = d.name; b.lastChild.textContent = d.date;
      b.addEventListener("click", function () { go(i, true); });
      b.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowRight" || k === "ArrowDown") n = (i + 1) % DATA.length;
        if (k === "ArrowLeft" || k === "ArrowUp") n = (i + DATA.length - 1) % DATA.length;
        if (n != null) { e.preventDefault(); go(n, true); tabBtns[n].focus(); }
      });
      tabs.appendChild(b); return b;
    });
    el.appendChild(tabs);

    var cur = -1, shown = -1, swapT = 0, timer = 0, inView = false, hover = false;
    var still = SHOT || mq.matches;
    var ease = "cubic-bezier(.16,1,.3,1)";

    function paint(i) {
      tabBtns.forEach(function (b, j) {
        var on = j === i;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
      });
      count.innerHTML = "<b>0" + (i + 1) + "</b> / 0" + DATA.length;
      // restart the fill bar
      var on = tabBtns[i]; on.classList.remove("is-on"); void on.offsetWidth; on.classList.add("is-on");
    }

    function go(i, user) {
      if (i === cur) { if (user) schedule(); return; }
      cur = i;
      clearTimeout(swapT);
      var inB = badges[i], outB = shown >= 0 ? badges[shown] : null;
      function show() {
        badges.forEach(function (b, j) {
          if (b.getAnimations) b.getAnimations().forEach(function (a) { a.cancel(); });
          b.classList.toggle("is-on", j === i);
        });
        shown = i;
      }
      if (!still && outB && outB !== inB && inB.animate) {
        badges.forEach(function (b) { if (b !== outB && b.getAnimations) b.getAnimations().forEach(function (a) { a.cancel(); }); b.classList.toggle("is-on", b === outB); });
        outB.animate([
          { transform: "rotateY(0deg) scale(1)" },
          { transform: "rotateY(-90deg) scale(.94)" }
        ], { duration: 240, easing: "cubic-bezier(.55,0,1,.45)", fill: "forwards" });
        swapT = setTimeout(function () {
          show();
          inB.animate([
            { transform: "rotateY(90deg) scale(.94)" },
            { transform: "rotateY(0deg) scale(1)" }
          ], { duration: 560, easing: ease });
        }, 240);
      } else {
        show();
      }
      paint(i);
      if (user) schedule();
    }

    function playing() { return !still && inView && !hover && !document.hidden; }
    function schedule() {
      clearTimeout(timer);
      el.classList.toggle("is-playing", !still);
      el.classList.toggle("is-paused", !playing());
      if (playing()) timer = setTimeout(function () { go((cur + 1) % DATA.length); schedule(); }, DUR);
    }
    function resume() {
      // restart the current item's cycle so the fill bar and the timer agree
      if (playing()) { paint(cur); }
      schedule();
    }

    el.addEventListener("mouseenter", function () { hover = true; schedule(); });
    el.addEventListener("mouseleave", function () { hover = false; resume(); });
    el.addEventListener("focusin", function () { hover = true; schedule(); });
    el.addEventListener("focusout", function (e) { if (!el.contains(e.relatedTarget)) { hover = false; resume(); } });
    document.addEventListener("visibilitychange", resume);
    if (mq.addEventListener) mq.addEventListener("change", function () { still = SHOT || mq.matches; resume(); });

    go(0);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var v = en[0].isIntersecting;
        if (v !== inView) { inView = v; resume(); }
      }, { threshold: 0.35 }).observe(el);
    } else { inView = true; schedule(); }
  }

  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-pi="campaign"]'), init); }
  window.PiCampaign = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
