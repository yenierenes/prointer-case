/* Device: journey — a deal post leaves a phone, rides the curved green band past the catalog and an LED strip,
   and lands as the shelf tag. Driven by scroll progress (position:sticky, no scroll-jacking).
   Fills every [data-pi="journey"]. URL: ?shot=1 (static mid-progress layout), ?p=0..1 (force progress).
   No-JS: if the element already contains the static row (.pi-journey__row-wrap) it is kept as is.
   Exposes only window.PiJourney.init(el). */
(function () {
  "use strict";
  var IMG = {
    post: ["prointer_m08-social_06_du-bon-au-bon-prix.webp", "Du Bon au Bon Prix post for chicken escalopes with an origin tag"],
    cat: ["prointer_m08-campaign_11_catalog-page.webp", "Pro-Inter catalog page for fruit and vegetables with the Petits Prix badge"],
    shelf: ["prointer_m08-campaign_12_instore-tags.webp", "Pro-Inter in-store campaign tag for Charentais melons and a butcher price tag for marinated beef skewers"]
  };
  var LED_TXT = "Du bon au bon prix ! · Escalopes de poulet 25,99 € · ";
  var STEPS = ["Feed", "Catalog", "LED", "Shelf"];
  var LINE = "One promise, <em>from feed</em> to shelf.";

  var qs = (function () { try { return new URLSearchParams(location.search); } catch (e) { return null; } })();
  var SHOT = !!(qs && qs.get("shot") === "1");
  var FORCE = qs && qs.get("p") != null && !isNaN(parseFloat(qs.get("p"))) ? Math.max(0, Math.min(1, parseFloat(qs.get("p")))) : null;
  if (SHOT && FORCE == null) FORCE = 0.5;
  var mqPin = window.matchMedia ? window.matchMedia("(min-width: 861px) and (prefers-reduced-motion: no-preference)") : { matches: true };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sub(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function ledHTML() {
    return '<div class="pi-journey__led" aria-hidden="true"><span class="pi-journey__led-txt">' + esc(LED_TXT + LED_TXT + LED_TXT + LED_TXT) + "</span></div>";
  }

  /* The static row: also the markup the page can place inside the element for no-JS. */
  function rowHTML(base) {
    function src(k) { return base + IMG[k][0]; }
    function row(i, media) { return '<li><figure><p class="pi-journey__row-lab"><span>0' + (i + 1) + "</span>" + STEPS[i] + "</p>" + media + "</figure></li>"; }
    return '<div class="pi-journey__row-wrap">' +
      '<p class="pi-journey__row-line">' + LINE + "</p>" +
      '<ol class="pi-journey__row">' +
        row(0, '<div class="pi-journey__media"><img alt="' + esc(IMG.post[1]) + '" src="' + src("post") + '" loading="lazy"></div>') +
        row(1, '<div class="pi-journey__media"><img alt="' + esc(IMG.cat[1]) + '" src="' + src("cat") + '" loading="lazy"></div>') +
        row(2, '<div class="pi-journey__media pi-journey__media--led">' + ledHTML() + "<p>LED strip, recreated in code</p></div>") +
        row(3, '<div class="pi-journey__media"><img alt="' + esc(IMG.shelf[1]) + '" src="' + src("shelf") + '" loading="lazy"></div>') +
      "</ol></div>";
  }

  function init(el) {
    if (!el || el.__piJourney) return;
    el.__piJourney = true;
    var base = el.getAttribute("data-img-base") || "img/";
    function src(k) { return base + IMG[k][0]; }
    el.classList.add("pi-journey");
    if (SHOT) el.classList.add("pi-journey--shot");

    var pinHTML =
      '<div class="pi-journey__pin">' +
        '<p class="pi-journey__line">' + LINE + "</p>" +
        '<div class="pi-journey__band" aria-hidden="true"><div class="pi-journey__band-in"><svg xmlns="http://www.w3.org/2000/svg">' +
          '<path class="pi-journey__b1" fill="none" stroke="var(--j-deep)" stroke-linecap="butt"/>' +
          '<g class="pi-journey__edge"><path class="pi-journey__b2" fill="none" stroke="var(--j-green)"/></g>' +
          '<g class="pi-journey__hair"><path class="pi-journey__b3" fill="none" stroke="rgba(255,255,255,.85)"/></g>' +
        "</svg></div></div>" +
        '<div class="pi-journey__phone" aria-hidden="true"><div class="pi-journey__screen">' +
          '<span class="pi-journey__notch"></span>' +
          '<div class="pi-journey__head"><span class="pi-journey__avatar"></span><span style="flex:1"><span class="pi-journey__sk" style="width:62%"></span><span class="pi-journey__sk" style="width:36%;margin-top:7px;opacity:.6"></span></span></div>' +
          '<div class="pi-journey__slot"><img alt="" src="' + src("post") + '"></div>' +
          '<div class="pi-journey__foot"><div class="pi-journey__icons"><i></i><i></i><i></i></div><span class="pi-journey__sk" style="width:74%"></span><span class="pi-journey__sk" style="width:46%;margin-top:7px;opacity:.6"></span></div>' +
        "</div></div>" +
        '<figure class="pi-journey__stop pi-journey__stop--cat"><span class="pi-journey__ring"></span><img alt="' + esc(IMG.cat[1]) + '" src="' + src("cat") + '" width="1280" height="1600"><figcaption>Catalog</figcaption></figure>' +
        '<figure class="pi-journey__stop pi-journey__stop--led"><span class="pi-journey__ring"></span>' + ledHTML() + "<figcaption>LED strip<small>recreated in code</small></figcaption></figure>" +
        '<div class="pi-journey__shelf-edge" aria-hidden="true"></div>' +
        '<div class="pi-journey__shelf" aria-hidden="true">Shelf</div>' +
        '<div class="pi-journey__pulse" aria-hidden="true"></div>' +
        '<div class="pi-journey__card"><img alt="' + esc(IMG.post[1]) + '" src="' + src("post") + '"><img alt="' + esc(IMG.shelf[1]) + '" src="' + src("shelf") + '"></div>' +
        '<div class="pi-journey__steps"><span class="pi-journey__track" aria-hidden="true"><span class="pi-journey__fill"></span></span><ol>' +
          STEPS.map(function (s, i) { return "<li><span>0" + (i + 1) + "</span>" + s + "</li>"; }).join("") + "</ol></div>" +
      "</div>";
    var keepRow = el.querySelector(".pi-journey__row-wrap");
    if (keepRow) el.insertAdjacentHTML("afterbegin", pinHTML);
    else el.innerHTML = pinHTML + rowHTML(base);
    el.classList.add("pi-journey--js");

    var $ = function (s) { return el.querySelector(s); };
    var pin = $(".pi-journey__pin"), line = $(".pi-journey__line");
    var band = $(".pi-journey__band"), bandIn = $(".pi-journey__band-in"), svg = $(".pi-journey__band svg");
    var b1 = $(".pi-journey__b1"), b2 = $(".pi-journey__b2"), b3 = $(".pi-journey__b3"), gEdge = $(".pi-journey__edge"), gHair = $(".pi-journey__hair");
    var phone = $(".pi-journey__phone"), screen = $(".pi-journey__screen"), head = $(".pi-journey__head"), avatar = $(".pi-journey__avatar");
    var slot = $(".pi-journey__slot"), slotImg = slot.querySelector("img"), foot = $(".pi-journey__foot");
    var cat = $(".pi-journey__stop--cat"), led = $(".pi-journey__stop--led"), ledBox = led.querySelector(".pi-journey__led"), ledTxt = led.querySelector(".pi-journey__led-txt");
    var rings = pin.querySelectorAll(".pi-journey__ring");
    var edge = $(".pi-journey__shelf-edge"), shelf = $(".pi-journey__shelf"), pulse = $(".pi-journey__pulse");
    var card = $(".pi-journey__card"), cardImgs = card.querySelectorAll("img");
    var steps = $(".pi-journey__steps"), fill = $(".pi-journey__fill"), stepLis = steps.querySelectorAll("li");

    function box(n, x, y, w, h) { var s = n.style; s.left = x + "px"; s.top = y + "px"; s.width = w + "px"; if (h != null) s.height = h + "px"; }

    var G = null;
    function layout() {
      var W = pin.clientWidth, H = pin.clientHeight;
      if (!W || !H) return;
      var gut = parseFloat(getComputedStyle(el).getPropertyValue("--gut")) || Math.max(20, Math.min(80, W * 0.055));

      // headline: display size, measured so nothing sits under it
      line.style.fontSize = clamp(Math.min(W * 0.054, H * 0.088), 36, 84) + "px";
      var top = Math.max(line.offsetTop + line.offsetHeight + H * 0.04, H * 0.2);
      var bottom = H * 0.955, room = bottom - top;

      // phone: ~70% of the stage height, left
      var ph = Math.min(room, H * 0.72), pw = ph * 0.546;
      if (pw > W * 0.28) { pw = W * 0.28; ph = pw / 0.546; }
      var sw = pw / 1.1, b = sw * 0.05, hh = sw * 0.2, sh = sw * 4 / 3;
      var px = gut, py = top + (room - ph) / 2;
      box(phone, px, py, pw, ph); phone.style.borderRadius = (pw * 0.14) + "px";
      var ss = screen.style; ss.left = ss.right = ss.top = ss.bottom = b + "px"; ss.borderRadius = (pw * 0.11) + "px";
      head.style.top = (b * 2.2) + "px"; head.style.height = hh + "px";
      avatar.style.width = avatar.style.height = (hh * 0.46) + "px";
      var slotTop = b * 2.2 + hh;
      slot.style.top = slotTop + "px"; slot.style.width = sw + "px"; slot.style.height = sh + "px";
      foot.style.top = (slotTop + sh + 14) + "px";
      var S = { x: px + pw / 2, y: py + b + slotTop + sh / 2 };

      // destination: shelf edge + slot (~45% of stage height), right
      var ht = Math.min(H * 0.45, room * 0.8), wt = ht * 0.75;
      var edgeY = top + room * 0.84, eh = Math.max(16, H * 0.045);
      var sl = W - gut * 1.15 - wt, st = edgeY - ht - 6;
      box(shelf, sl, st, wt, ht);
      box(pulse, sl - 4, st - 4, wt + 8, ht + 8);
      box(edge, sl - Math.max(40, W * 0.05), edgeY, W, eh); edge.style.left = (sl - Math.max(40, W * 0.05)) + "px"; edge.style.width = (W - sl + Math.max(40, W * 0.05)) + "px";
      var E = { x: sl + wt / 2, y: st + ht / 2 };
      card.style.width = wt + "px"; card.style.height = ht + "px";

      // stops on the band, between phone and shelf
      var zl = px + pw, zr = sl, zw = zr - zl;
      var P1 = { x: lerp(zl, zr, 0.3), y: top + room * 0.34 };
      var P2 = { x: lerp(zl, zr, 0.72), y: top + room * 0.66 };
      var ch = Math.min(H * 0.27, zw * 0.42 * 1.25), cw = ch * 0.8;
      box(cat, P1.x - cw / 2, P1.y - ch * 0.3, cw);
      var lw = Math.min(W * 0.3, zw * 0.52), lh = Math.max(30, lw / 9);
      box(led, P2.x - lw / 2, P2.y - lh / 2, lw);
      ledBox.style.height = lh + "px"; ledTxt.style.fontSize = (lh * 0.6) + "px";

      // labels under the journey
      var stl = zl + Math.max(24, W * 0.03);
      box(steps, stl, H - Math.max(44, H * 0.06), W - gut - stl);

      // band: Catmull-Rom through off-left → phone → stops → shelf → off-right
      var pts = [{ x: -W * 0.06, y: S.y + H * 0.1 }, S, P1, P2, E, { x: W * 1.06, y: E.y - H * 0.12 }];
      var ext = [pts[0]].concat(pts).concat([pts[pts.length - 1]]), segs = [];
      for (var i = 1; i < ext.length - 2; i++) {
        var p0 = ext[i - 1], p1 = ext[i], p2 = ext[i + 1], p3 = ext[i + 2];
        segs.push([p1, { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p2]);
      }
      var d = "M" + pts[0].x.toFixed(1) + " " + pts[0].y.toFixed(1);
      segs.forEach(function (s) { d += " C" + [s[1], s[2], s[3]].map(function (q) { return q.x.toFixed(1) + " " + q.y.toFixed(1); }).join(" "); });
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var bw = Math.max(46, H * 0.1);
      b1.setAttribute("d", d); b2.setAttribute("d", d); b3.setAttribute("d", d);
      b1.setAttribute("stroke-width", bw.toFixed(1));
      b2.setAttribute("stroke-width", Math.max(6, H * 0.013).toFixed(1));
      b3.setAttribute("stroke-width", Math.max(1.5, H * 0.003).toFixed(1));
      gEdge.setAttribute("transform", "translate(0," + (-bw / 2).toFixed(1) + ")");
      gHair.setAttribute("transform", "translate(0," + (-bw / 2 - Math.max(9, H * 0.017)).toFixed(1) + ")");

      G = { W: W, H: H, segs: segs, wt: wt, ht: ht, s0: sw / wt, sT: Math.max(0.24 * H / ht, 0.52), zl: zl, lw: lw };
      render(lastP);
    }

    function bez(s, u) {
      var v = 1 - u, a = v * v * v, bb = 3 * v * v * u, c = 3 * v * u * u, e = u * u * u;
      var dx = 3 * v * v * (s[1].x - s[0].x) + 6 * v * u * (s[2].x - s[1].x) + 3 * u * u * (s[3].x - s[2].x);
      var dy = 3 * v * v * (s[1].y - s[0].y) + 6 * v * u * (s[2].y - s[1].y) + 3 * u * u * (s[3].y - s[2].y);
      return { x: a * s[0].x + bb * s[1].x + c * s[2].x + e * s[3].x, y: a * s[0].y + bb * s[1].y + c * s[2].y + e * s[3].y, a: Math.atan2(dy, dx) };
    }
    // the card rides segments 1..3 (phone → catalog → LED → shelf)
    function along(t) { var k = Math.min(2, Math.floor(t * 3)); return bez(G.segs[k + 1], t * 3 - k); }

    var lastP = FORCE != null ? FORCE : 0;
    function render(p) {
      lastP = p;
      if (!G) return;
      var lift = smooth(sub(p, 0.03, 0.1));
      var tl = sub(p, 0.1, 0.86), t = lerp(tl, smooth(tl), 0.5);
      var land = smooth(sub(p, 0.86, 0.93)), swap = smooth(sub(p, 0.89, 0.96)), pl = sub(p, 0.93, 1);
      var pt = along(t);

      var s;
      if (t <= 1 / 3) s = lerp(G.s0 * (1 + 0.05 * lift), G.sT, smooth(t * 3));
      else if (t <= 2 / 3) s = G.sT;
      else s = lerp(G.sT, 1, smooth(t * 3 - 2));
      s *= 1 + 0.035 * Math.sin(Math.PI * pl);
      var ride = smooth(Math.min(1, t * 5)) * smooth(Math.min(1, (1 - t) * 5));
      var y = pt.y - lift * (1 - Math.min(1, t * 4)) * 16 - ride * G.ht * s * 0.46;
      var rot = ride * (pt.a * 180 / Math.PI) * 0.16;
      card.style.transform = "translate3d(" + (pt.x - G.wt / 2).toFixed(1) + "px," + (y - G.ht / 2).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg) scale(" + s.toFixed(4) + ")";
      cardImgs[1].style.opacity = swap.toFixed(3);
      cardImgs[0].style.opacity = (1 - swap * 0.999).toFixed(3);
      slotImg.style.opacity = (1 - 0.75 * lift).toFixed(3);
      shelf.style.opacity = (1 - land).toFixed(3);
      pulse.style.opacity = (pl > 0 ? (1 - pl) * 0.9 : 0).toFixed(3);
      pulse.style.transform = "scale(" + (1 + 0.1 * pl).toFixed(4) + ")";

      // band draws ahead of the card, reaching the right edge on landing
      var head_ = pt.x + G.wt * s * 0.5 + G.W * 0.06;
      var rev = lerp(Math.max(G.zl + G.W * 0.03, t > 0 ? head_ : 0), G.W, land);
      rev = clamp(rev, 0, G.W);
      band.style.transform = "translate3d(" + (rev - G.W).toFixed(1) + "px,0,0)";
      bandIn.style.transform = "translate3d(" + (G.W - rev).toFixed(1) + "px,0,0)";

      // stops: dim → lit as the card reaches them; a short lift on contact
      var litC = smooth(sub(t, 0.24, 0.33)), litL = smooth(sub(t, 0.57, 0.66));
      var hitC = smooth(clamp(1 - Math.abs(t - 1 / 3) / 0.1, 0, 1)), hitL = smooth(clamp(1 - Math.abs(t - 2 / 3) / 0.1, 0, 1));
      cat.style.opacity = (0.3 + 0.7 * litC).toFixed(3);
      led.style.opacity = (0.3 + 0.7 * litL).toFixed(3);
      cat.style.transform = "translate3d(0," + (hitC * 10).toFixed(1) + "px,0) scale(" + (1 + hitC * 0.05).toFixed(3) + ")";
      led.style.transform = "translate3d(0," + (hitL * 10).toFixed(1) + "px,0) scale(" + (1 + hitL * 0.05).toFixed(3) + ")";
      rings[0].style.opacity = hitC.toFixed(3); rings[1].style.opacity = hitL.toFixed(3);
      ledTxt.style.transform = "translate3d(" + (-(p * G.lw * 2) - 6).toFixed(1) + "px,-50%,0)";

      var idx = land > 0.5 ? 3 : t >= 0.58 ? 2 : t >= 0.25 ? 1 : 0;
      for (var i = 0; i < stepLis.length; i++) stepLis[i].classList.toggle("is-on", i === idx);
      fill.style.transform = "scaleX(" + clamp(0.06 * lift + 0.84 * t + 0.1 * land, 0, 1).toFixed(4) + ")";
    }

    var ticking = false, active = false;
    function progress() {
      var r = el.getBoundingClientRect(), total = r.height - pin.clientHeight;
      return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
    }
    function tick() { ticking = false; render(FORCE != null ? FORCE : progress()); }
    function onScroll() { if (active && !ticking) { ticking = true; requestAnimationFrame(tick); } }
    function mode() {
      active = mqPin.matches && !SHOT && FORCE == null;
      if (mqPin.matches) { layout(); tick(); }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    var rt = 0;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (mqPin.matches) layout(); onScroll(); }, 80); });
    if (mqPin.addEventListener) mqPin.addEventListener("change", mode);
    if ("ResizeObserver" in window) new ResizeObserver(function () { if (mqPin.matches) layout(); }).observe(pin);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (mqPin.matches) layout(); });
    mode();
  }

  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-pi="journey"]'), init); }
  window.PiJourney = { init: init, rowHTML: function (base) { return rowHTML(base || "img/"); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
