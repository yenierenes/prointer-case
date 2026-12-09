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
  var mqPin = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: no-preference)") : { matches: true };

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
          '<div class="pi-journey__feed">' +
          '<div class="pi-journey__prev"><span class="pi-journey__prev-img"></span><div class="pi-journey__icons"><i></i><i></i><i></i></div><span class="pi-journey__sk" style="width:70%"></span><span class="pi-journey__sk" style="width:40%;margin-top:7px;opacity:.6"></span></div>' +
          '<div class="pi-journey__head"><span class="pi-journey__avatar"></span><span style="flex:1"><span class="pi-journey__sk" style="width:62%"></span><span class="pi-journey__sk" style="width:36%;margin-top:7px;opacity:.6"></span></span></div>' +
          '<div class="pi-journey__slot"><img alt="" src="' + src("post") + '"></div>' +
          '<div class="pi-journey__foot"><div class="pi-journey__icons"><i></i><i></i><i></i></div><span class="pi-journey__sk" style="width:74%"></span><span class="pi-journey__sk" style="width:46%;margin-top:7px;opacity:.6"></span></div>' +
          "</div>" +
        "</div></div>" +
        '<div class="pi-journey__cshadow" aria-hidden="true"></div>' +
        '<figure class="pi-journey__stop pi-journey__stop--cat"><span class="pi-journey__ring"></span><img alt="' + esc(IMG.cat[1]) + '" src="' + src("cat") + '" width="1280" height="1600"><figcaption>Catalog</figcaption></figure>' +
        '<figure class="pi-journey__stop pi-journey__stop--led"><span class="pi-journey__ring"></span>' + ledHTML() + "<figcaption>LED strip<small>recreated in code</small></figcaption></figure>" +
        '<div class="pi-journey__shelf-edge" aria-hidden="true"></div>' +
        '<div class="pi-journey__shelf" aria-hidden="true">Shelf</div>' +
        '<div class="pi-journey__pulse" aria-hidden="true"></div>' +
        '<div class="pi-journey__card"><img alt="' + esc(IMG.post[1]) + '" src="' + src("post") + '"><img alt="' + esc(IMG.shelf[1]) + '" src="' + src("shelf") + '"><span class="pi-journey__gloss" aria-hidden="true"></span></div>' +
        '<div class="pi-journey__steps"><span class="pi-journey__track" aria-hidden="true"><span class="pi-journey__fill"></span><span class="pi-journey__marker"></span></span><ol>' +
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
    var steps = $(".pi-journey__steps"), fill = $(".pi-journey__fill"), marker = $(".pi-journey__marker"), stepLis = steps.querySelectorAll("li");
    var feed = $(".pi-journey__feed"), prev = $(".pi-journey__prev"), cshadow = $(".pi-journey__cshadow"), gloss = $(".pi-journey__gloss");

    function box(n, x, y, w, h) { var s = n.style; s.left = x + "px"; s.top = y + "px"; s.width = w + "px"; s.height = h != null ? h + "px" : ""; }

    var G = null;
    var G = null;
    function buildPhone(px, py, pw) {
      var sw = pw / 1.1, b = sw * 0.05, hh = sw * 0.2, sh = sw * 4 / 3, ph = pw / 0.546;
      box(phone, px, py, pw, ph); phone.style.borderRadius = (pw * 0.14) + "px";
      var ss = screen.style; ss.left = ss.right = ss.top = ss.bottom = b + "px"; ss.borderRadius = (pw * 0.11) + "px";
      head.style.top = (b * 2.2) + "px"; head.style.height = hh + "px";
      avatar.style.width = avatar.style.height = (hh * 0.46) + "px";
      var slotTop = b * 2.2 + hh;
      slot.style.top = slotTop + "px"; slot.style.width = sw + "px"; slot.style.height = sh + "px";
      foot.style.top = (slotTop + sh + 14) + "px";
      var K = sh * 0.24;
      prev.style.top = (-K + 4) + "px"; prev.style.height = (K - 8) + "px";
      return { sw: sw, sh: sh, ph: ph, K: K, S: { x: px + pw / 2, y: py + b + slotTop + sh / 2 } };
    }
    function spline(pts) {
      var ext = [pts[0]].concat(pts).concat([pts[pts.length - 1]]), segs = [];
      for (var i = 1; i < ext.length - 2; i++) {
        var p0 = ext[i - 1], p1 = ext[i], p2 = ext[i + 1], p3 = ext[i + 2];
        segs.push([p1, { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p2]);
      }
      return segs;
    }
    function drawBand(segs, W, H, bw, V) {
      var s0 = segs[0][0], d = "M" + s0.x.toFixed(1) + " " + s0.y.toFixed(1);
      segs.forEach(function (s) { d += " C" + [s[1], s[2], s[3]].map(function (q) { return q.x.toFixed(1) + " " + q.y.toFixed(1); }).join(" "); });
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      b1.setAttribute("d", d); b2.setAttribute("d", d); b3.setAttribute("d", d);
      b1.setAttribute("stroke-width", bw.toFixed(1));
      var ew = Math.max(V ? 4 : 6, bw * 0.13), hw = Math.max(1.5, bw * 0.03), gap = Math.max(V ? 6 : 9, bw * 0.17);
      b2.setAttribute("stroke-width", ew.toFixed(1));
      b3.setAttribute("stroke-width", hw.toFixed(1));
      gEdge.setAttribute("transform", V ? "translate(" + (-bw / 2).toFixed(1) + ",0)" : "translate(0," + (-bw / 2).toFixed(1) + ")");
      gHair.setAttribute("transform", V ? "translate(" + (-bw / 2 - gap).toFixed(1) + ",0)" : "translate(0," + (-bw / 2 - gap).toFixed(1) + ")");
    }

    function layout() {
      var W = pin.clientWidth, H = pin.clientHeight;
      if (!W || !H) return;
      var gut = parseFloat(getComputedStyle(el).getPropertyValue("--gut")) || Math.max(20, Math.min(80, W * 0.055));
      var V = W <= 860;
      el.classList.toggle("pi-journey--v", V);

      // headline: display size, measured so nothing sits under it
      line.style.fontSize = (V ? clamp(Math.min(W * 0.085, H * 0.05), 28, 44) : clamp(Math.min(W * 0.054, H * 0.088), 36, 84)) + "px";
      var top = Math.max(line.offsetTop + line.offsetHeight + H * (V ? 0.03 : 0.04), H * (V ? 0.12 : 0.2));
      var bottom = H * (V ? 0.975 : 0.955), room = bottom - top;
      var S, Ph, wt, ht, sl, st, edgeY, eh, P1, P2, pts, cw, lw, lh, bw, stepBox, stepSize;

      if (!V) {
        // landscape: phone left, shelf right, the band runs across
        var ph = Math.min(room, H * 0.72), pw = ph * 0.546;
        if (pw > W * 0.28) pw = W * 0.28;
        Ph = buildPhone(gut, top + (room - pw / 0.546) / 2, pw); S = Ph.S;
        ht = Math.min(H * 0.45, room * 0.8); wt = ht * 0.75;
        edgeY = top + room * 0.84; eh = Math.max(16, H * 0.045);
        sl = W - gut - wt; st = edgeY - ht - 6;
        var zl = gut + pw, zr = sl, zw = zr - zl;
        P1 = { x: lerp(zl, zr, 0.3), y: top + room * 0.34 };
        P2 = { x: lerp(zl, zr, 0.72), y: top + room * 0.66 };
        var ch = Math.min(H * 0.27, zw * 0.42 * 1.25); cw = ch * 0.8;
        box(cat, P1.x - cw / 2, P1.y - ch * 0.3, cw);
        lw = Math.min(W * 0.3, zw * 0.52); lh = Math.max(30, lw / 9);
        box(led, P2.x - lw / 2, P2.y - lh / 2, lw);
        var stl = zl + Math.max(24, W * 0.03);
        stepBox = [stl, H - Math.max(44, H * 0.06), W - gut - stl, null]; stepSize = (W - gut - stl) / 4;
        pts = [{ x: -W * 0.06, y: S.y + H * 0.1 }, S, P1, P2, { x: sl + wt / 2, y: st + ht / 2 }, { x: W * 1.06, y: st + ht / 2 - H * 0.12 }];
        bw = Math.max(46, H * 0.1);
      } else {
        // portrait: phone top-left, the band runs down the screen, shelf bottom-right
        var pwv = Math.min(room * 0.4 * 0.546, W * 0.42);
        Ph = buildPhone(gut, top, pwv); S = Ph.S;
        ht = room * 0.28; wt = ht * 0.75;
        eh = 14; edgeY = bottom - eh;
        sl = W - gut - wt; st = edgeY - ht - 4;
        var chv = room * 0.2; cw = chv * 0.8;
        P1 = { x: W * 0.42, y: top + room * 0.46 };
        box(cat, W - gut - cw, P1.y - chv / 2, cw);
        lw = Math.min(W * 0.44, sl - gut - 16); lh = Math.max(24, lw / 8);
        P2 = { x: W * 0.66, y: top + room * 0.6 };
        box(led, gut, P2.y - lh / 2, lw);
        var sx = gut + pwv + Math.max(20, W * 0.07);
        stepSize = Math.min(38, Ph.ph / 6);
        stepBox = [sx, top + 8, W - gut - sx, stepSize * 3 + 20];
        pts = [{ x: S.x - W * 0.06, y: S.y - Ph.ph * 0.25 }, S, P1, P2, { x: sl + wt / 2, y: st + ht / 2 }, { x: sl + wt / 2 + W * 0.12, y: H * 1.08 }];
        bw = clamp(W * 0.11, 34, 56);
      }

      box(shelf, sl, st, wt, ht);
      box(pulse, sl - 4, st - 4, wt + 8, ht + 8);
      var eL = sl - Math.max(V ? 16 : 40, W * 0.05);
      box(edge, eL, edgeY, W - eL, eh);
      card.style.width = wt + "px"; card.style.height = ht + "px";
      cshadow.style.width = wt + "px"; cshadow.style.height = (ht * 0.24) + "px";
      ledBox.style.height = lh + "px"; ledTxt.style.fontSize = (lh * 0.6) + "px";
      box(steps, stepBox[0], stepBox[1], stepBox[2], stepBox[3]);
      steps.style.setProperty("--row", stepSize + "px");

      var segs = spline(pts);
      drawBand(segs, W, H, bw, V);
      var sTmin = V ? 0.6 : Math.max(0.24 * H / ht, 0.52);
      G = { W: W, H: H, V: V, segs: segs, wt: wt, ht: ht, s0: Ph.sw / wt, sT: sTmin, zl: V ? Ph.S.y + Ph.ph * 0.5 : gut + Ph.sw * 1.1, lw: lw, K: Ph.K, step: stepSize };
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

    // depth: each layer drifts at its own rate, along the journey's axis
    function par(p) { var D = G.V ? G.H * 0.6 : G.W; return { band: -(p - 0.5) * D * 0.012, stops: -(p - 0.5) * D * 0.022, phone: 0 }; }
    function ax(v) { return G.V ? "translate3d(0," + v.toFixed(1) + "px,0)" : "translate3d(" + v.toFixed(1) + "px,0,0)"; }

    // the card's pose at progress p
    function pose(p) {
      var lift = smooth(sub(p, 0.09, 0.15));
      var tl = sub(p, 0.15, 0.86), t = lerp(tl, smooth(tl), 0.5);
      var land = smooth(sub(p, 0.86, 0.92));
      var u = sub(p, 0.86, 1), o = u > 0 ? Math.exp(-4.2 * u) * Math.sin(u * Math.PI * 2.6) : 0; // overshoot → settle
      var pt = along(t), P = par(p);
      var s;
      if (t <= 1 / 3) s = lerp(G.s0 * (1 + 0.05 * lift), G.sT, smooth(t * 3));
      else if (t <= 2 / 3) s = G.sT;
      else s = lerp(G.sT, 1, smooth(t * 3 - 2));
      s *= 1 + 0.045 * o;
      var ride = smooth(Math.min(1, t * 5)) * smooth(Math.min(1, (1 - t) * 5));
      var off = t < 0.5 ? lerp(P.phone, P.band, smooth(Math.min(1, t * 4))) : lerp(P.band, 0, smooth((t - 0.5) * 2));
      var dev = pt.a * 180 / Math.PI - (G.V ? 90 : 0);
      if (dev > 180) dev -= 360; if (dev < -180) dev += 360;
      var x = pt.x, y = pt.y - lift * (1 - Math.min(1, t * 4)) * 18 + o * G.ht * 0.03;
      if (G.V) y += off; else { x += off; y -= ride * G.ht * s * 0.46; }
      return {
        t: t, lift: lift, land: land, o: o, s: s, ride: ride, P: P, x: x, y: y, by: pt.y,
        rz: ride * dev * 0.2, ry: ride * (-12 + 7 * Math.sin(t * Math.PI * 3)), rx: ride * clamp(dev * 0.35, -10, 10) + lift * (1 - ride) * 6
      };
    }
    function tf(q) {
      return "translate3d(" + (q.x - G.wt / 2).toFixed(1) + "px," + (q.y - G.ht / 2).toFixed(1) + "px,0) perspective(1100px) rotateX(" + q.rx.toFixed(2) + "deg) rotateY(" + q.ry.toFixed(2) + "deg) rotateZ(" + q.rz.toFixed(2) + "deg) scale(" + q.s.toFixed(4) + ")";
    }

    var lastP = FORCE != null ? FORCE : 0;
    function render(p) {
      lastP = p;
      if (!G) return;
      var q = pose(p), t = q.t, P = q.P, V = G.V;
      card.style.transform = tf(q);
      card.style.opacity = p >= 0.085 ? "1" : "0";
      var swap = smooth(sub(p, 0.89, 0.96)), pl = sub(p, 0.9, 1);
      cardImgs[1].style.opacity = swap.toFixed(3);
      cardImgs[0].style.opacity = (1 - swap * 0.999).toFixed(3);
      gloss.style.opacity = (q.ride * 0.9).toFixed(3);
      gloss.style.transform = "translate3d(" + ((t * 2 - 1) * 70).toFixed(1) + "%,0,0)";

      // soft shadow under the riding card
      cshadow.style.opacity = (0.75 * q.ride).toFixed(3);
      var shy = V ? q.y + G.ht * q.s * 0.42 : q.by - G.ht * 0.08;
      cshadow.style.transform = "translate3d(" + (q.x - G.wt / 2 + (V ? 10 : 0)).toFixed(1) + "px," + (shy - G.ht * 0.12).toFixed(1) + "px,0) scale(" + (q.s * (0.85 + 0.15 * (1 - q.ride))).toFixed(3) + "," + q.s.toFixed(3) + ")";

      // phone: the feed scrolls up to the deal post, then the post lifts out
      var fe = smooth(sub(p, 0, 0.085));
      feed.style.transform = "translate3d(0," + ((1 - fe) * G.K).toFixed(1) + "px,0)";
      slotImg.style.opacity = (1 - 0.75 * q.lift).toFixed(3);
      phone.style.transform = ax(P.phone);

      // destination: slot, shelf-edge nudge, landing pulse
      shelf.style.opacity = (1 - q.land).toFixed(3);
      edge.style.transform = "translate3d(0," + (Math.max(0, q.o) * 7).toFixed(2) + "px,0)";
      pulse.style.opacity = (pl > 0 ? Math.sin(Math.min(1, pl * 3) * Math.PI / 2) * (1 - pl) : 0).toFixed(3);
      pulse.style.transform = "scale(" + (1 + 0.14 * pl).toFixed(4) + ")";

      // band draws ahead of the card (clip by two opposite translations); drifts on its own depth layer
      var D = V ? G.H : G.W;
      var head_ = (V ? q.y + G.ht * q.s * 0.5 + G.H * 0.04 : q.x + G.wt * q.s * 0.5 + G.W * 0.06);
      var rev = clamp(lerp(Math.max(G.zl + D * 0.02, t > 0 ? head_ : 0), D, q.land), 0, D);
      band.style.transform = ax(rev - D);
      bandIn.style.transform = ax(D - rev);
      svg.style.transform = ax(P.band);

      // stops: dim → lit, ring burst + scale pop as the card passes
      [[cat, rings[0], 1 / 3], [led, rings[1], 2 / 3]].forEach(function (z) {
        var ts = z[2], lit = smooth(sub(t, ts - 0.09, ts));
        var pop = Math.sin(Math.PI * sub(t, ts - 0.05, ts + 0.07)) * 0.07;
        var burst = sub(t, ts - 0.01, ts + 0.09);
        z[0].style.opacity = (0.3 + 0.7 * lit).toFixed(3);
        z[0].style.transform = (V ? "translate3d(0," + P.stops.toFixed(1) + "px,0)" : "translate3d(" + P.stops.toFixed(1) + "px," + (pop * 120).toFixed(1) + "px,0)") + " scale(" + (1 + pop).toFixed(4) + ")";
        z[1].style.opacity = (burst > 0 && burst < 1 ? 1 - burst : 0).toFixed(3);
        z[1].style.transform = "scale(" + (1 + burst * 0.28).toFixed(4) + ")";
      });
      ledTxt.style.transform = "translate3d(" + (-(p * G.lw * 2) - 6).toFixed(1) + "px,-50%,0)";

      // labels: a marker slides along with the journey (across on desktop, down on phones)
      var f = t < 2 / 3 ? t * 3 : 2 + (t - 2 / 3) * 1.5 + q.land * 0.5;
      f = clamp(f, 0, 3);
      marker.style.transform = ax(f * G.step);
      var idx = Math.min(3, Math.floor(f + 0.2));
      for (var i = 0; i < stepLis.length; i++) stepLis[i].classList.toggle("is-on", i === idx);
      var fs = V ? clamp(f / 3, 0, 1) : clamp((f + 0.5) / 4, 0, 1);
      fill.style.transform = (V ? "scaleY(" : "scaleX(") + fs.toFixed(4) + ")";
    }

    // scroll → target progress; the shown progress follows with a light lerp so it never steps
    var active = false, raf = 0, cur = lastP, target = lastP;
    function progress() {
      var r = el.getBoundingClientRect(), total = r.height - pin.clientHeight;
      var off = parseFloat(getComputedStyle(pin).top) || 0;
      return total > 0 ? clamp((off - r.top) / total, 0, 1) : 0;
    }
    function loop() {
      raf = 0;
      target = progress();
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      render(cur);
      if (cur !== target) raf = requestAnimationFrame(loop);
    }
    function onScroll() { if (active && !raf) raf = requestAnimationFrame(loop); }
    function mode() {
      active = mqPin.matches && !SHOT && FORCE == null;
      if (!mqPin.matches) return;
      layout();
      if (active) { cur = target = progress(); render(cur); } else render(FORCE != null ? FORCE : 0);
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
