/* Pro-Inter case · device: LED strip  (data-pi="led", data-size="thin|big")
   A fine-pitch full-colour LED video strip playing designed artwork, as in the stores'
   3840 x 256 counter strips. The artwork (bold sans, line icons, red price tags, green campaign
   badges; words and prices only from Pro-Inter's own material) is pre-rendered once at 4x and
   sampled down to LED resolution. Each frame: window of the artwork -> tiny LED-res canvas
   (sub-pixel scroll) -> nearest-neighbour upscale to device pixels -> multiplied by a static
   pixel-structure layer (soft emitters, black gaps, faint RGB fringe, module seams and
   non-uniformity). A blurred copy gives the bloom. Draws only when visible, <= 60 fps.

   data-text (optional): items separated by "|", each prefixed with a code:
     w: promise / label, white caps (gets a line icon when it names a known promise)
     a: product name, white bold as written
     g: campaign word on a green badge      r: label on a red band
     R: price, set as a red price tag (e.g. "R:25,99 €")
   On the big panel, rows are separated by "||". */
(function () {
  'use strict';
  var NS = 'led';
  var SHOT = /[?&]shot=1\b/.test(location.search);
  var mqRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function still() { return SHOT || mqRM.matches; }

  /* ---------- content (from the posts, tags, campaign system and the counter-band artwork) ---------- */
  var THIN = 'g:DU BON AU BON PRIX ! | a:Mandarines le filet de 1 kg | R:0,49 € | r:OFFRE FLASH | ' +
    'a:Escalopes de poulet les 5 kg à | R:25,99 € | g:PETITS PRIX ! | a:Melon Charentais au kg | R:1,99 € | ' +
    'g:LES OFFRES GAGNANTES | a:Brochettes de bœuf marinées | R:15,99 € | w:Viande 100% halal certifiée';
  var BIG = [
    { v: 20, t: 'w:Viande 100% halal certifiée | w:Origine sélectionnée | w:Fraîcheur bien préservée | ' +
      'w:Découpe par nos bouchers | w:Morceaux tendres et savoureux | w:Pour grillades et cuisine' },
    { v: 30, t: 'g:DU BON AU BON PRIX ! | r:OFFRE FLASH | g:PETITS PRIX ! | g:LES OFFRES GAGNANTES | g:GRANDE RENTRÉE' },
    { v: -20, t: 'a:Mandarines le filet de 1 kg | R:0,49 € | a:Escalopes de poulet les 5 kg à | R:25,99 € | ' +
      'a:Melon Charentais au kg | R:1,99 € | a:Brochettes de bœuf marinées | R:15,99 €' },
    { v: 15, t: 'w:Du 1er au 6 décembre | w:Du 26 au 29 novembre | w:Du 20 juin au 23 juin | ' +
      'w:Du 25 août au 5 septembre | w:Origine Espagne | w:Origine Pays-Bas | w:Boucherie 1,99' }
  ];
  var C = { white: '#ffffff', green: '#00B538', red: '#E62623', black: '#000000' };   // Pro-Inter green and red at full strength

  function parseItems(str) {
    return str.split('|').map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
      var m = /^([ragwR]):\s*/.exec(s), k = 'w';
      if (m) { k = m[1]; s = s.slice(m[0].length); }
      return { k: k, text: s };
    });
  }
  function label(items) { return items.map(function (i) { return i.text; }).join(' · '); }

  /* ---------- line icons (white strokes, green accents, like the counter-band artwork) ---------- */
  function iconFor(t) {
    t = t.toLowerCase();
    if (/halal/.test(t)) return 'halal';
    if (/origine/.test(t)) return 'origin';
    if (/fra[iî]cheur/.test(t)) return 'fresh';
    if (/d[ée]coupe|boucher/.test(t)) return 'knife';
    if (/morceaux/.test(t)) return 'steak';
    if (/grillade/.test(t)) return 'grill';
    if (/anchois/.test(t)) return 'fish';
    return null;
  }
  function drawIcon(c, kind, x, y, s, lw) {
    c.save(); c.translate(x, y); c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = C.white; c.fillStyle = C.white;
    var h = s / 2, i;
    c.beginPath();
    if (kind === 'halal') {                       // rosette with ribbons
      for (i = 0; i <= 24; i++) { var a = i / 24 * Math.PI * 2, r = h * (i % 2 ? 0.78 : 0.86); c[i ? 'lineTo' : 'moveTo'](h + Math.cos(a) * r * 0.86, h * 0.86 + Math.sin(a) * r * 0.86); }
      c.closePath(); c.stroke();
      c.beginPath(); c.arc(h, h * 0.86, h * 0.48, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(h * 0.62, h * 1.5); c.lineTo(h * 0.42, s * 0.98); c.lineTo(h * 0.7, s * 0.9); c.lineTo(h * 0.86, s);
      c.moveTo(h * 1.38, h * 1.5); c.lineTo(h * 1.58, s * 0.98); c.lineTo(h * 1.3, s * 0.9); c.lineTo(h * 1.14, s); c.stroke();
      c.fillStyle = C.green; c.beginPath(); c.arc(h, h * 0.86, h * 0.22, 0, Math.PI * 2); c.fill();
    } else if (kind === 'origin') {               // rolling green fields under a white outline, a tree
      c.fillStyle = C.green;
      c.moveTo(0, s); c.lineTo(0, s * 0.7); c.quadraticCurveTo(s * 0.45, s * 0.42, s, s * 0.66); c.lineTo(s, s); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, s * 0.52); c.quadraticCurveTo(s * 0.4, s * 0.24, s * 0.72, s * 0.42); c.stroke();
      c.beginPath(); c.moveTo(s * 0.82, s * 0.6); c.lineTo(s * 0.82, s * 0.3); c.stroke();
      c.beginPath(); c.arc(s * 0.82, s * 0.2, s * 0.13, 0, Math.PI * 2); c.stroke();
    } else if (kind === 'fresh') {                // snowflake + thermometer
      for (i = 0; i < 3; i++) { var b = i * Math.PI / 3; c.moveTo(s * 0.34 + Math.cos(b) * s * 0.3, h + Math.sin(b) * s * 0.3); c.lineTo(s * 0.34 - Math.cos(b) * s * 0.3, h - Math.sin(b) * s * 0.3); }
      c.moveTo(s * 0.8, s * 0.1); c.lineTo(s * 0.8, s * 0.66); c.stroke();
      c.beginPath(); c.arc(s * 0.8, s * 0.8, s * 0.12, 0, Math.PI * 2); c.stroke();
      c.fillStyle = C.green; c.fillRect(s * 0.92, s * 0.22, s * 0.08, lw); c.fillRect(s * 0.92, s * 0.36, s * 0.08, lw); c.fillRect(s * 0.92, s * 0.5, s * 0.08, lw);
    } else if (kind === 'knife') {                // butcher's knife
      c.moveTo(s * 0.06, s * 0.72); c.lineTo(s * 0.66, s * 0.24); c.quadraticCurveTo(s * 0.8, s * 0.24, s * 0.74, s * 0.4); c.lineTo(s * 0.2, s * 0.84); c.closePath(); c.stroke();
      c.beginPath(); c.strokeStyle = C.green; c.moveTo(s * 0.72, s * 0.34); c.lineTo(s * 0.96, s * 0.12); c.stroke();
    } else if (kind === 'steak') {                // steak outline
      c.moveTo(s * 0.12, h); c.bezierCurveTo(s * 0.1, s * 0.12, s * 0.9, s * 0.08, s * 0.94, s * 0.42);
      c.bezierCurveTo(s * 0.98, s * 0.8, s * 0.5, s * 0.92, s * 0.3, s * 0.84); c.bezierCurveTo(s * 0.12, s * 0.78, s * 0.14, s * 0.66, s * 0.12, h); c.stroke();
      c.beginPath(); c.arc(s * 0.62, s * 0.42, s * 0.12, 0, Math.PI * 2); c.stroke();
    } else if (kind === 'grill') {                // kettle grill with green flame
      c.moveTo(s * 0.1, s * 0.42); c.lineTo(s * 0.9, s * 0.42); c.moveTo(s * 0.14, s * 0.42); c.quadraticCurveTo(h, s * 0.9, s * 0.86, s * 0.42);
      c.moveTo(s * 0.34, s * 0.66); c.lineTo(s * 0.2, s); c.moveTo(s * 0.66, s * 0.66); c.lineTo(s * 0.8, s); c.stroke();
      c.beginPath(); c.strokeStyle = C.green; c.moveTo(s * 0.36, s * 0.32); c.quadraticCurveTo(s * 0.3, s * 0.1, h, 0); c.quadraticCurveTo(s * 0.62, s * 0.18, s * 0.64, s * 0.32); c.stroke();
    } else if (kind === 'fish') {
      c.moveTo(s * 0.06, h); c.quadraticCurveTo(s * 0.4, s * 0.12, s * 0.74, h); c.quadraticCurveTo(s * 0.4, s * 0.88, s * 0.06, h);
      c.moveTo(s * 0.74, h); c.lineTo(s * 0.96, s * 0.3); c.lineTo(s * 0.96, s * 0.7); c.closePath(); c.stroke();
    }
    c.restore();
  }

  /* ---------- artwork: laid out at 4x, sampled down to LED resolution ---------- */
  var SS = 4;
  function buildArt(items, rows, font) {
    var H = rows * SS, u = rows * SS;           // u: one "strip height" in hi-res px
    var m = document.createElement('canvas').getContext('2d');
    function fnt(w, k) { return w + ' ' + Math.round(u * k) + 'px ' + font; }
    function capH(f) { m.font = f; var mt = m.measureText('H'); return mt.actualBoundingBoxAscent || parseFloat(f) * 0.7; }
    var gap = u * 0.95, segs = [], x = gap / 2;
    items.forEach(function (it) {
      var s = { it: it, x: x }, f, w;
      if (it.k === 'w') {
        s.t = it.text.toUpperCase(); s.f = fnt(900, 0.56); m.font = s.f; w = m.measureText(s.t).width;
        s.icon = iconFor(it.text); s.iw = s.icon ? u * 0.8 : 0; s.w = w + (s.icon ? s.iw + u * 0.3 : 0);
      } else if (it.k === 'a') {
        s.t = it.text; s.f = fnt(700, 0.6); m.font = s.f; s.w = m.measureText(s.t).width;
      } else if (it.k === 'g') {
        s.t = it.text.toUpperCase(); s.f = fnt(900, 0.52); m.font = s.f; s.tw = m.measureText(s.t).width; s.w = s.tw + u * 0.9;
      } else if (it.k === 'r') {
        s.t = it.text.toUpperCase(); s.f = fnt(900, 0.56); m.font = s.f; s.tw = m.measureText(s.t).width; s.w = s.tw + u * 1.1;
      } else if (it.k === 'R') {                                // price tag: big integer, superscript €, decimals
        var p = /^\s*(\d+)\s*,\s*(\d+)/.exec(it.text) || [0, it.text.replace(/\D/g, ''), '00'];
        s.int = p[1]; s.dec = ',' + p[2];
        s.fi = fnt(900, 0.94); s.fs = fnt(900, 0.4);
        m.font = s.fi; s.iw = m.measureText(s.int).width;
        m.font = s.fs; s.sw = Math.max(m.measureText(s.dec).width, m.measureText('€').width);
        s.w = u * 0.22 + s.iw + u * 0.04 + s.sw + u * 0.2;
      }
      x += s.w + gap; segs.push(s);
    });
    var W = Math.ceil(x - gap / 2 + gap / 2);
    W = Math.ceil(W / SS) * SS;
    var hi = document.createElement('canvas'); hi.width = W; hi.height = H;
    var c = hi.getContext('2d');
    c.fillStyle = C.black; c.fillRect(0, 0, W, H);
    c.textBaseline = 'alphabetic';
    var boxes = [];
    segs.forEach(function (s, i) {
      var it = s.it, ch, base;
      if (it.k === 'w') {
        var ix = s.x;
        if (s.icon) { drawIcon(c, s.icon, ix, (H - s.iw) / 2, s.iw, Math.max(SS * 1.7, u * 0.075)); ix += s.iw + u * 0.3; }
        ch = capH(s.f); c.font = s.f; c.fillStyle = C.white; c.fillText(s.t, ix, (H + ch) / 2);
      } else if (it.k === 'a') {
        ch = capH(s.f); c.font = s.f; c.fillStyle = C.white; c.fillText(s.t, s.x, (H + ch) / 2);
      } else if (it.k === 'g') {
        var bh = u * 0.84, by = (H - bh) / 2;
        c.fillStyle = C.green; roundRect(c, s.x, by, s.w, bh, bh / 2); c.fill();
        ch = capH(s.f); c.font = s.f; c.fillStyle = C.white; c.fillText(s.t, s.x + (s.w - s.tw) / 2, (H + ch) / 2);
      } else if (it.k === 'r') {
        c.fillStyle = C.red; c.fillRect(s.x, 0, s.w, H);
        ch = capH(s.f); c.font = s.f; c.fillStyle = C.white; c.fillText(s.t, s.x + (s.w - s.tw) / 2, (H + ch) / 2);
      } else if (it.k === 'R') {
        var ty = SS, th = H - SS * 2;
        c.fillStyle = C.red; c.fillRect(s.x, ty, s.w, th);
        var ci = capH(s.fi), cs = capH(s.fs);
        base = ty + (th + ci) / 2;
        c.fillStyle = C.white; c.font = s.fi; c.fillText(s.int, s.x + u * 0.22, base);
        c.font = s.fs; var sx = s.x + u * 0.22 + s.iw + u * 0.04;
        c.fillText('€', sx, base - ci + cs);              // € top-aligned with the numerals
        c.fillText(s.dec, sx, base);                           // decimals on the baseline
        boxes.push({ s: s.x / SS, e: (s.x + s.w) / SS });
      }
      // a small green dot between items, like the artwork's rhythm
      var dx = s.x + s.w + gap / 2;
      c.fillStyle = C.green; c.beginPath(); c.arc(dx, H / 2, Math.max(SS * 1.2, u * 0.05), 0, Math.PI * 2); c.fill();
    });
    // sample down to LED resolution (area-averaged by halving)
    var cur = hi, cw = W, chh = H;
    while (cw > W / SS) {
      var nw = cw / 2, nh = chh / 2, nx = document.createElement('canvas'); nx.width = nw; nx.height = nh;
      var nc = nx.getContext('2d'); nc.imageSmoothingEnabled = true; nc.imageSmoothingQuality = 'high';
      // last step: a firmer tone curve, as LED processors drive the panel (crisp edges, slightly blown whites)
      if (nw <= W / SS && 'filter' in nc) nc.filter = 'contrast(1.35) saturate(1.2)';
      nc.drawImage(cur, 0, 0, nw, nh); cur = nx; cw = nw; chh = nh;
    }
    return { cv: cur, w: cw, h: chh, boxes: boxes };
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); c.closePath();
  }

  /* ---------- pixel structure: one emitter tile (soft square, black gap, faint RGB fringe) ---------- */
  function hash(x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function tile(P) {
    var t = document.createElement('canvas'); t.width = P; t.height = P;
    var tc = t.getContext('2d'), id = tc.createImageData(P, P), d = id.data, N = 4, mx = 0;
    var q0 = P <= 4 ? 0.46 : 0.4;   // tiny device pitches: keep letters solid
    for (var y = 0; y < P; y++) for (var x = 0; x < P; x++) {
      var r = 0, g = 0, b = 0;
      for (var sy = 0; sy < N; sy++) for (var sx = 0; sx < N; sx++) {
        var dx = (x + (sx + 0.5) / N) / P - 0.5, dy = (y + (sy + 0.5) / N) / P - 0.5;
        var q = Math.pow(Math.pow(Math.abs(dx), 4) + Math.pow(Math.abs(dy), 4), 0.25);   // rounded square
        // emitter fills ~80 % of the pitch at full value; thin soft edge, gap <= ~20 % of pitch
        var v = 1 - Math.min(1, Math.max(0, (q - q0) / 0.07));
        v = v * v * (3 - 2 * v);
        r += v; g += v; b += v;
      }
      var k = (y * P + x) * 4, n = N * N;
      d[k] = r / n * 255; d[k + 1] = g / n * 255; d[k + 2] = b / n * 255; d[k + 3] = 255;
      if (d[k] > mx) mx = d[k];
    }
    // normalise: emitter centres always reach full white, whatever the device pitch
    var f = mx > 0 ? 255 / mx : 1;
    for (var j = 0; j < d.length; j += 4) { d[j] = Math.min(255, d[j] * f); d[j + 1] = Math.min(255, d[j + 1] * f); d[j + 2] = Math.min(255, d[j + 2] * f); }
    tc.putImageData(id, 0, 0);
    return t;
  }

  /* ---------- shared page-scroll velocity (px/s, smoothed) ---------- */
  var VEL = { t: -1, y: 0, v: 0 };
  function scrollVel(t) {
    if (t === VEL.t) return VEL.v;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0, dt = VEL.t < 0 ? 0 : (t - VEL.t) / 1000;
    if (dt > 0 && dt < 0.25) VEL.v += ((y - VEL.y) / dt - VEL.v) * Math.min(1, dt * 5); else VEL.v = 0;
    VEL.t = t; VEL.y = y; return VEL.v;
  }

  /* ---------- one strip of LED modules ---------- */
  function Strip(sign, items, v, idx) {
    this.sign = sign; this.items = items; this.v = v; this.idx = idx; this.off = 0;
    var glass = document.createElement('div'); glass.className = 'pi-led__glass';
    this.cv = document.createElement('canvas'); this.cv.className = 'pi-led__px';
    glass.appendChild(this.cv);
    this.bl = document.createElement('canvas'); this.bl.className = 'pi-led__bloom';
    glass.setAttribute('aria-hidden', 'true'); this.bl.setAttribute('aria-hidden', 'true');
    this.glass = glass;
    this.led = document.createElement('canvas');
    this.boxes = [];
  }
  Strip.prototype.layout = function (pitch, dpr) {
    var W = this.glass.clientWidth, H = this.glass.clientHeight;
    if (!W || !H) return false;
    var P = Math.max(2, Math.round(pitch * dpr)), pc = P / dpr;
    var rows = Math.max(8, Math.floor(H / pc)), cols = Math.ceil(W / pc);
    var top = Math.round((H - rows * pc) / 2 * dpr) / dpr;
    this.P = P; this.pc = pc; this.cols = cols; this.rowsChanged = rows !== this.rows; this.rows = rows;
    var cw = cols * pc, ch = rows * pc;
    this.cv.width = cols * P; this.cv.height = rows * P;
    this.cv.style.width = cw + 'px'; this.cv.style.height = ch + 'px'; this.cv.style.top = top + 'px';
    this.led.width = cols + 2; this.led.height = rows;
    this.bl.width = cols; this.bl.height = rows;
    this.bl.style.width = cw + 'px'; this.bl.style.height = ch + 'px';
    this.bl.style.left = this.glass.offsetLeft + 'px'; this.bl.style.top = (this.glass.offsetTop + top) + 'px';
    this.lc = this.led.getContext('2d'); this.dc = this.cv.getContext('2d'); this.bc = this.bl.getContext('2d');
    // static structure layer: emitter pattern x module non-uniformity x module seams
    var st = document.createElement('canvas'); st.width = cols * P; st.height = rows * P;
    var sc = st.getContext('2d');
    sc.fillStyle = sc.createPattern(tile(P), 'repeat'); sc.fillRect(0, 0, st.width, st.height);
    sc.globalCompositeOperation = 'multiply';
    var mod = Math.max(16, Math.round(320 / pc));           // modules ~320 CSS px wide
    for (var m = 0, x = 0; x < cols; m++, x += mod) {
      var g = Math.round(255 * (0.975 + 0.025 * hash(m + 1, this.idx + 3)));    // mild module non-uniformity
      sc.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')';
      sc.fillRect(x * P, 0, mod * P, st.height);
      if (x > 0) { sc.fillStyle = 'rgb(205,205,205)'; sc.fillRect(x * P - 1, 0, 1, st.height); }   // faint module joint
    }
    this.struct = st;
    return true;
  };
  Strip.prototype.build = function (font) {
    this.art = buildArt(this.items, this.rows, font);
    this.boxes = this.art.boxes.map(function (b) { return { s: b.s, e: b.e, vis: false, t: -1e9 }; });
  };
  Strip.prototype.draw = function (t, power) {
    if (!this.art || !this.lc) return;
    var a = this.art, lc = this.lc, cols = this.cols, rows = this.rows, w = a.w;
    var x0 = ((Math.round(this.off) % w) + w) % w;      // whole-LED steps, as a real strip scrolls: stays razor-sharp
    lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1;
    lc.fillStyle = '#000'; lc.fillRect(0, 0, cols + 2, rows);
    lc.imageSmoothingEnabled = true;
    lc.globalAlpha = power;
    for (var x = -x0; x < cols; x += w) lc.drawImage(a.cv, x, 0);
    // price tags pulse once each time one scrolls into view
    lc.globalCompositeOperation = 'lighter';
    var live = !still();
    this.boxes.forEach(function (b) {
      var bw = b.e - b.s, xs = ((b.s - x0) % w + w) % w;
      var vis = xs < cols || xs > w - bw;
      if (vis && !b.vis && live) b.t = t;
      b.vis = vis;
      var k = t - b.t;
      if (vis && k >= 0 && k < 700) {
        var px = xs > w - bw ? xs - w : xs;
        lc.globalAlpha = 0.32 * Math.sin(Math.PI * k / 700) * power;
        lc.fillStyle = '#ff6a50'; lc.fillRect(px, 0, bw, rows);
      }
    });
    lc.globalAlpha = 1; lc.globalCompositeOperation = 'source-over';
    // LED surface: nearest-neighbour upscale, then the pixel structure
    var dc = this.dc, P = this.P;
    dc.imageSmoothingEnabled = false;
    dc.globalCompositeOperation = 'copy';
    dc.drawImage(this.led, 0, 0, cols, rows, 0, 0, cols * P, rows * P);
    dc.globalCompositeOperation = 'multiply';
    dc.drawImage(this.struct, 0, 0);
    dc.globalCompositeOperation = 'source-over';
    // bloom source
    this.bc.globalCompositeOperation = 'copy';
    this.bc.drawImage(this.led, 0, 0);
  };

  /* ---------- the sign ---------- */
  function Sign(el) {
    var self = this;
    this.el = el;
    this.big = el.getAttribute('data-size') === 'big';
    var custom = el.getAttribute('data-text');
    var defs;
    if (this.big) {
      defs = BIG.map(function (d) { return { v: d.v, items: parseItems(d.t) }; });
      if (custom) custom.split('||').forEach(function (t, i) { if (defs[i] && t.trim()) defs[i].items = parseItems(t); });
    } else defs = [{ v: 30, items: parseItems(custom || THIN) }];   // LED px/s: 30 = one step every 2 frames at 60 Hz

    el.classList.add('pi-led', this.big ? 'pi-led--big' : 'pi-led--thin', 'pi-led--live');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'LED sign: ' + defs.map(function (d) { return label(d.items); }).join(' · '));
    el.innerHTML = '';
    var cab = document.createElement('div'); cab.className = 'pi-led__cab'; cab.setAttribute('aria-hidden', 'true');
    el.appendChild(cab);
    this.strips = defs.map(function (d, i) { var s = new Strip(self, d.items, d.v, i); cab.appendChild(s.glass); return s; });
    this.strips.forEach(function (s) { cab.appendChild(s.bl); });
    var sheen = document.createElement('div'); sheen.className = 'pi-led__sheen'; cab.appendChild(sheen);

    this.visible = false; this.raf = 0; this.last = 0; this.lastDraw = 0; this.k = 1;
    this.powerT = still() ? -1e9 : null;
    this.font = (getComputedStyle(el).getPropertyValue('--f-body') || '').trim() || 'Mandioca, system-ui, sans-serif';
    this.ready = false;

    var go = function () { self.ready = true; self.layout(true); self.kick(); };
    if (document.fonts && document.fonts.load) {
      var fam = this.font;
      Promise.all([document.fonts.load('900 40px ' + fam), document.fonts.load('700 40px ' + fam)])
        .then(go, go);
      setTimeout(function () { if (!self.ready) go(); }, 1500);
    } else go();

    if (window.ResizeObserver) new ResizeObserver(function () { if (self.ready) self.layout(false); }).observe(el);
    else window.addEventListener('resize', function () { if (self.ready) self.layout(false); });

    var setVis = function (v) {
      if (v === self.visible) return;
      self.visible = v;
      if (v && self.powerT === null) self.powerT = performance.now();     // soft power-on, first time in view
      self.kick();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { setVis(e.isIntersecting); }); }, { rootMargin: '40px 0px' }).observe(el);
    }
    var check = function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
      setVis(r.bottom > -40 && r.top < vh + 40);
    };
    window.addEventListener('scroll', check, { passive: true });
    check();
    document.addEventListener('visibilitychange', function () { self.kick(); });
    if (mqRM.addEventListener) mqRM.addEventListener('change', function () { if (still()) self.powerT = -1e9; self.kick(); self.drawAll(performance.now()); });
  }

  Sign.prototype.pitch = function () {
    var narrow = (window.innerWidth || 1440) <= 600;
    return this.big ? (narrow ? 2 : 3) : 2;     // fine pitch: text must read like normal bold type
  };
  Sign.prototype.layout = function (force) {
    var dpr = Math.min(3, window.devicePixelRatio || 1), pitch = this.pitch(), self = this;
    this.strips.forEach(function (s) {
      if (!s.layout(pitch, dpr)) return;
      if (force || s.rowsChanged || !s.art) s.build(self.font);
    });
    this.drawAll(performance.now());
  };
  Sign.prototype.power = function (t) {
    if (still()) return 1;
    if (this.powerT === null) return 0;
    var p = Math.min(1, Math.max(0, (t - this.powerT) / 900));
    return p * p * (3 - 2 * p);
  };
  Sign.prototype.drawAll = function (t) {
    if (!this.ready) return;
    var pw = this.power(t);
    this.strips.forEach(function (s) { s.draw(t, pw); });
  };
  Sign.prototype.kick = function () {
    var self = this;
    var run = this.ready && this.visible && !document.hidden && !still();
    if (run && !this.raf) {
      this.last = 0;
      var tick = function (t) {
        if (!(self.ready && self.visible && !document.hidden && !still())) { self.raf = 0; return; }
        self.raf = requestAnimationFrame(tick);
        if (self.lastDraw && t - self.lastDraw < 15) return;            // cap at ~60 fps
        var dt = self.last ? Math.min(0.1, (t - self.last) / 1000) : 0; self.last = t; self.lastDraw = t;
        // page scrolling nudges the pace by at most +-25 %, never reversing
        var target = 1 + Math.max(-0.25, Math.min(0.25, scrollVel(t) / 2400));
        self.k += (target - self.k) * Math.min(1, dt * 4);
        self.strips.forEach(function (s) { s.off += s.v * self.k * dt; });
        self.drawAll(t);
      };
      this.raf = requestAnimationFrame(tick);
    }
    if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (!run && still() && this.ready) { this.strips.forEach(function (s) { s.off = 0; }); this.drawAll(0); }
  };

  function init(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var els = scope.matches && scope.matches('[data-pi="' + NS + '"]') ? [scope] : scope.querySelectorAll('[data-pi="' + NS + '"]');
    Array.prototype.forEach.call(els, function (el) {
      if (el.__piLed) return;
      try { el.__piLed = new Sign(el); } catch (e) { if (window.console) console.error('[pi-led]', e); }
    });
  }
  window.piDevices = window.piDevices || {};
  window.piDevices.led = init;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
})();
