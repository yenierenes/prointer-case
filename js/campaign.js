/* Device: campaign — one large badge coin-flips through the four campaign names; the shared parts stay still
   (and are visibly "held" during each flip). Fills every [data-pi="campaign"]. Exposes only window.PiCampaign.init(el). */
(function () {
  "use strict";
  var DATA = [
    { name: "Les Offres Gagnantes", date: "20–23 June 2026", img: "pi_badge_1.webp" },
    { name: "Grande Rentrée Petits Prix!", date: "25 Aug–5 Sep 2026", img: "pi_badge_2.webp" },
    { name: "Du Bon au Bon Prix!", date: "Oct–Dec 2026", img: "pi_badge_3.webp" },
    { name: "Offre Flash", date: "1–6 Dec 2026", img: "pi_badge_4.webp" }
  ];
  var DUR = 1600, FLIP = 450;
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
    var shadow = h("span", "pi-campaign__shadow"); shadow.setAttribute("aria-hidden", "true");
    var coin = h("div", "pi-campaign__coin");
    function face(cls) {
      var f = h("figure", "pi-campaign__face " + cls);
      var img = new Image(520, 520); f.appendChild(img);
      var sh = h("span", "pi-campaign__shine"); sh.setAttribute("aria-hidden", "true"); f.appendChild(sh);
      coin.appendChild(f); return { f: f, img: img, shine: sh };
    }
    var front = face("pi-campaign__face--front"), back = face("pi-campaign__face--back");
    back.f.setAttribute("aria-hidden", "true"); back.img.alt = "";
    stage.appendChild(shadow); stage.appendChild(coin);
    var count = h("p", "pi-campaign__count"); count.setAttribute("aria-hidden", "true");
    stage.appendChild(count);
    body.appendChild(stage);
    // preload every badge so a flip never waits
    var pre = DATA.map(function (d) { var i = new Image(); i.src = base + d.img; return i; });

    var shared = h("div", "pi-campaign__shared");
    shared.appendChild(h("p", "pi-campaign__shared-h", "What every offer shares"));
    var parts = h("ul", "pi-campaign__parts");
    var held = [];
    [["date", "Date band", 725, 129, "Date band: DU 26 AU 29 NOVEMBRE"],
     ["price", "Price box", 303, 193, "Red price box: les 5 kg à 25,99 €"],
     ["origin", "Origin tag", 371, 129, "Origin tag: Origine Pays-Bas"]].forEach(function (p) {
      var li = h("li", "pi-campaign__part pi-campaign__part--" + p[0]);
      var fig = h("figure", "pi-campaign__fig");
      var wrap = h("span", "pi-campaign__pin");
      var img = new Image(p[2], p[3]); img.src = base + "pi_part_" + p[0] + ".webp"; img.alt = p[4]; img.decoding = "async";
      var lock = h("span", "pi-campaign__tick"); lock.setAttribute("aria-hidden", "true");
      wrap.appendChild(img); wrap.appendChild(lock);
      fig.appendChild(wrap); fig.appendChild(h("figcaption", "", p[1]));
      li.appendChild(fig); parts.appendChild(li);
      held.push({ img: img, lock: lock });
    });
    shared.appendChild(parts);
    body.appendChild(shared);
    el.appendChild(body);

    var tabs = h("div", "pi-campaign__tabs");
    tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Campaign names");
    var tabBtns = DATA.map(function (d, i) {
      var b = h("button", "pi-campaign__tab", '<span class="pi-campaign__tab-name"></span><span class="pi-campaign__tab-date"></span><span class="pi-campaign__bar" aria-hidden="true"><i></i></span>');
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", stage.id);
      b.children[0].textContent = d.name; b.children[1].textContent = d.date;
      b.addEventListener("click", function () { holdAfterClick(); go(i, true); });
      b.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowRight" || k === "ArrowDown") n = (i + 1) % DATA.length;
        if (k === "ArrowLeft" || k === "ArrowUp") n = (i + DATA.length - 1) % DATA.length;
        if (n != null) { e.preventDefault(); go(n, true); tabBtns[n].focus(); }
      });
      tabs.appendChild(b); return b;
    });
    el.appendChild(tabs);

    var cur = -1, backIdx = 0, timer = 0, inView = false, kbd = false, clickHold = false, clickT = 0, flipping = null;
    var still = SHOT || mq.matches;

    function setFace(fc, i) {
      fc.img.src = base + DATA[i].img;
      if (fc === front) fc.img.alt = DATA[i].name + " campaign badge, " + DATA[i].date;
    }

    function paint(i) {
      tabBtns.forEach(function (b, j) {
        var on = j === i;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
      });
      count.innerHTML = "<b>0" + (i + 1) + "</b> / 0" + DATA.length;
      restartBar();
    }
    function restartBar() {
      tabBtns.forEach(function (b) { var bar = b.querySelector(".pi-campaign__bar i"); if (bar.getAnimations) bar.getAnimations().forEach(function (a) { a.cancel(); }); });
      if (still || cur < 0 || !tabBtns[cur].animate) return;
      var bar = tabBtns[cur].querySelector(".pi-campaign__bar i");
      bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: DUR, easing: "linear", fill: "forwards" });
      if (!playing()) bar.getAnimations().forEach(function (a) { a.pause(); });
    }

    function hold() {
      held.forEach(function (p, k) {
        var d = { duration: FLIP + 260, delay: k * 70, easing: "cubic-bezier(.16,1,.3,1)" };
        p.lock.animate([
          { opacity: 0, transform: "scale(1.025)" },
          { opacity: 1, transform: "scale(1)", offset: 0.3 },
          { opacity: 1, transform: "scale(1)", offset: 0.7 },
          { opacity: 0, transform: "scale(1)" }
        ], d);
        p.img.animate([
          { transform: "none" },
          { transform: "translate3d(0,1.5px,0) scale(.985)", offset: 0.3 },
          { transform: "none" }
        ], { duration: 620, delay: k * 70, easing: "cubic-bezier(.33,0,.2,1)" });
      });
    }

    function flipTo(i) {
      if (flipping) { var f0 = flipping; flipping = null; f0.cancel(); setFace(front, backIdx); }
      setFace(back, i); backIdx = i;
      var go_ = function () {
        var a = coin.animate([
          { transform: "rotateX(0deg) rotateY(0deg) scale(1)" },
          { transform: "rotateX(8deg) rotateY(90deg) scale(.9)", offset: 0.5 },
          { transform: "rotateX(0deg) rotateY(180deg) scale(1)" }
        ], { duration: FLIP, easing: "cubic-bezier(.62,0,.3,1)" });
        flipping = a;
        shadow.animate([
          { transform: "scaleX(1)", opacity: 1 },
          { transform: "scaleX(.35)", opacity: 0.55, offset: 0.5 },
          { transform: "scaleX(1)", opacity: 1 }
        ], { duration: FLIP, easing: "cubic-bezier(.62,0,.3,1)" });
        [front.shine, back.shine].forEach(function (s, k) {
          s.animate([
            { transform: "translate3d(-120%,0,0)", opacity: 0 },
            { opacity: 1, offset: 0.45 },
            { transform: "translate3d(120%,0,0)", opacity: 0 }
          ], { duration: FLIP * 0.9, delay: k * FLIP * 0.1, easing: "cubic-bezier(.4,0,.2,1)" });
        });
        hold();
        setTimeout(function () {
          if (flipping !== a) return;
          setFace(front, i);
          flipping = null;
        }, FLIP);
      };
      if (back.img.decode) back.img.decode().then(go_, go_); else go_();
    }

    function go(i, user) {
      if (i === cur) { if (user) schedule(); return; }
      var first = cur < 0;
      cur = i;
      if (first || still || !coin.animate) setFace(front, i);
      else flipTo(i);
      paint(i);
      if (user) schedule();
    }

    function playing() { return !still && inView && !kbd && !clickHold && !document.hidden; }
    function holdAfterClick() {
      clearTimeout(clickT); clickHold = true;
      clickT = setTimeout(function () { clickHold = false; restartBar(); schedule(); }, DUR);
    }
    function schedule() {
      clearTimeout(timer);
      el.classList.toggle("is-playing", !still);
      tabBtns.forEach(function (b) { var bar = b.querySelector(".pi-campaign__bar i"); if (bar.getAnimations) bar.getAnimations().forEach(function (a) { if (playing()) a.play(); else a.pause(); }); });
      if (playing()) timer = setTimeout(function () { go((cur + 1) % DATA.length); schedule(); }, remaining());
    }
    function remaining() {
      var bar = cur >= 0 && tabBtns[cur].querySelector(".pi-campaign__bar i");
      var a = bar && bar.getAnimations && bar.getAnimations()[0];
      return a && a.currentTime != null ? Math.max(60, DUR - a.currentTime) : DUR;
    }

    // no pause on hover; pause only while a tab has keyboard focus (and for one cycle after a click)
    tabs.addEventListener("focusin", function (e) {
      var fv = false; try { fv = e.target.matches(":focus-visible"); } catch (x) { fv = true; }
      if (fv) { kbd = true; schedule(); }
    });
    tabs.addEventListener("focusout", function (e) { if (!tabs.contains(e.relatedTarget)) { kbd = false; restartBar(); schedule(); } });
    document.addEventListener("visibilitychange", schedule);
    if (mq.addEventListener) mq.addEventListener("change", function () { still = SHOT || mq.matches; restartBar(); schedule(); });

    // fit: if the page gives the card a fixed height, shrink the badge stage (and the gaps) until the content fits
    var fitting = false;
    function fit() {
      if (fitting) return; fitting = true;
      el.style.removeProperty("--c-stage"); el.style.removeProperty("--c-shared"); el.classList.remove("is-tight");
      var over = el.scrollHeight - el.clientHeight;
      if (over > 1 && el.clientWidth > 820) {
        el.classList.add("is-tight");
        var cs = getComputedStyle(el), padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), padH = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
        var size = Math.max(180, Math.min(el.clientHeight - padV, (el.clientWidth - padH) * 0.46));
        el.style.setProperty("--c-stage", size + "px");
        // the right column decides the height: narrow the shared parts first, then the badge if still needed
        var sw = shared.getBoundingClientRect().width;
        for (var k = 0; k < 6 && el.scrollHeight - el.clientHeight > 1 && sw > 300; k++) {
          sw = Math.max(300, sw - (el.scrollHeight - el.clientHeight) * 2.4 - 4);
          el.style.setProperty("--c-shared", sw + "px");
        }
        for (k = 0; k < 4 && el.scrollHeight - el.clientHeight > 1; k++) {
          size = Math.max(180, size - (el.scrollHeight - el.clientHeight) - 2);
          el.style.setProperty("--c-stage", size + "px");
        }
      }
      fitting = false;
    }    if ("ResizeObserver" in window) new ResizeObserver(function () { requestAnimationFrame(fit); }).observe(el);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener("load", fit);
    go(0);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var v = en[0].isIntersecting;
        if (v !== inView) { inView = v; schedule(); }
      }, { threshold: 0.35 }).observe(el);
    } else { inView = true; schedule(); }
  }

  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-pi="campaign"]'), init); }
  window.PiCampaign = { init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
