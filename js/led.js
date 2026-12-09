/* Pro-Inter case · device: LED strip  (data-pi="led", data-size="thin|big")
   A dot-matrix LED sign drawn at LED resolution on a tiny canvas, scaled up with
   nearest-neighbour and cut into round LEDs by a CSS mask; a blurred copy gives the bloom.
   Words and prices come only from Pro-Inter's own campaign material. */
(function () {
  'use strict';
  var NS = 'led';

  /* ---------- palette (index -> rgb) ---------- */
  var PAL = [
    null,                 // 0 off
    [255, 46, 34],        // 1 r  red
    [255, 172, 28],       // 2 a  amber
    [24, 226, 92],        // 3 g  green
    [246, 242, 232],      // 4 w  white
    [120, 118, 112],      // 5 dim (separators)
    [228, 30, 22]         // 6 price-box ground (inverse items)
  ];
  var OFF = [34, 27, 25];
  var CODE = { r: 1, a: 2, g: 3, w: 4 };

  /* ---------- 5x7 font, 10-row cell: 2 accent rows, 7 body rows, 1 descender ---------- */
  var G = {
    'A': [14, 17, 17, 17, 31, 17, 17], 'B': [30, 17, 17, 30, 17, 17, 30], 'C': [14, 17, 16, 16, 16, 17, 14],
    'D': [28, 18, 17, 17, 17, 18, 28], 'E': [31, 16, 16, 30, 16, 16, 31], 'F': [31, 16, 16, 30, 16, 16, 16],
    'G': [14, 17, 16, 23, 17, 17, 15], 'H': [17, 17, 17, 31, 17, 17, 17], 'I': [14, 4, 4, 4, 4, 4, 14],
    'J': [7, 2, 2, 2, 2, 18, 12], 'K': [17, 18, 20, 24, 20, 18, 17], 'L': [16, 16, 16, 16, 16, 16, 31],
    'M': [17, 27, 21, 21, 17, 17, 17], 'N': [17, 17, 25, 21, 19, 17, 17], 'O': [14, 17, 17, 17, 17, 17, 14],
    'P': [30, 17, 17, 30, 16, 16, 16], 'Q': [14, 17, 17, 17, 21, 18, 13], 'R': [30, 17, 17, 30, 20, 18, 17],
    'S': [15, 16, 16, 14, 1, 1, 30], 'T': [31, 4, 4, 4, 4, 4, 4], 'U': [17, 17, 17, 17, 17, 17, 14],
    'V': [17, 17, 17, 17, 17, 10, 4], 'W': [17, 17, 17, 21, 21, 21, 10], 'X': [17, 17, 10, 4, 10, 17, 17],
    'Y': [17, 17, 17, 10, 4, 4, 4], 'Z': [31, 1, 2, 4, 8, 16, 31],
    '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31],
    '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
    '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14],
    '9': [14, 17, 17, 15, 1, 2, 12],
    '!': [4, 4, 4, 4, 4, 0, 4], ',': [0, 0, 0, 0, 0, 12, 4, 8], '.': [0, 0, 0, 0, 0, 12, 12],
    '·': [0, 0, 0, 12, 12, 0, 0], '%': [24, 25, 2, 4, 8, 19, 3], '€': [7, 8, 30, 8, 30, 8, 7],
    '-': [0, 0, 0, 14, 0, 0, 0], '/': [1, 1, 2, 4, 8, 16, 16], ':': [0, 12, 12, 0, 12, 12, 0],
    '\'': [4, 4, 8, 0, 0, 0, 0], '’': [4, 4, 8, 0, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
    '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '&': [12, 18, 20, 8, 21, 18, 13],
    '×': [0, 17, 10, 4, 10, 17, 0], 'Œ': [15, 20, 20, 23, 20, 20, 15],
    '◆': [0, 4, 14, 31, 14, 4, 0]
  };
  var ACC = { acute: [2, 4], grave: [8, 4], circ: [4, 10], diaer: [10, 0] };
  var COMPOSED = {
    'É': ['E', 'acute'], 'È': ['E', 'grave'], 'Ê': ['E', 'circ'], 'Ë': ['E', 'diaer'],
    'À': ['A', 'grave'], 'Â': ['A', 'circ'], 'Î': ['I', 'circ'], 'Ï': ['I', 'diaer'],
    'Ô': ['O', 'circ'], 'Û': ['U', 'circ'], 'Ù': ['U', 'grave'], 'Ü': ['U', 'diaer'],
    'Ç': ['C', 'cedil']
  };
  var CELL = 10;

  /* glyph -> {w, rows[10] as bitmasks with bit (w-1) = leftmost column} */
  var cache = {};
  function glyph(ch) {
    if (cache[ch]) return cache[ch];
    var rows = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], base = ch, mark = null, g;
    if (COMPOSED[ch]) { base = COMPOSED[ch][0]; mark = COMPOSED[ch][1]; }
    g = G[base];
    if (!g) { cache[ch] = { w: 3, rows: rows }; return cache[ch]; } // space / unknown
    for (var i = 0; i < 7; i++) rows[i + 2] = g[i];
    if (g.length > 7) rows[9] = g[7];
    if (mark === 'cedil') rows[9] = 4;
    else if (mark) { rows[0] = ACC[mark][0]; rows[1] = ACC[mark][1]; }
    var fixed = /[0-9]/.test(base), lo = 4, hi = 0;
    if (fixed) { lo = 0; hi = 4; } else {
      var or = 0; for (i = 0; i < CELL; i++) or |= rows[i];
      for (var c = 0; c < 5; c++) if (or & (16 >> c)) { if (c < lo) lo = c; if (c > hi) hi = c; }
    }
    var w = hi - lo + 1, out = [];
    for (i = 0; i < CELL; i++) out.push((rows[i] >> (4 - hi)) & ((1 << w) - 1));
    cache[ch] = { w: w, rows: out };
    return cache[ch];
  }

  /* ---------- content (from the campaign posts, tags, campaign system and LED test) ---------- */
  var THIN = 'g:DU BON AU BON PRIX ! | a:Mandarines 0,49 € | r:OFFRE FLASH | a:Escalopes de poulet 25,99 € | ' +
    'g:PETITS PRIX ! | a:Melon Charentais 1,99 € | r:LES OFFRES GAGNANTES | ' +
    'a:Brochettes de bœuf marinées 15,99 € | w:Boucherie 1,99';
  var BIG = [
    { s: 1, v: 16, t: 'w:Viande 100% halal certifiée | w:Origine sélectionnée | w:Fraîcheur bien préservée | ' +
      'w:Découpe par nos bouchers | w:Morceaux tendres et savoureux | w:Pour grillades et cuisine' },
    { s: 2, v: 26, t: 'g:DU BON AU BON PRIX ! | r:OFFRE FLASH | g:PETITS PRIX ! | r:LES OFFRES GAGNANTES' },
    { s: 1, v: -20, t: 'a:Mandarines le filet de 1 kg | R:0,49 € | a:Escalopes de poulet les 5 kg à | R:25,99 € | ' +
      'a:Melon Charentais au kg | R:1,99 € | a:Brochettes de bœuf marinées | R:15,99 €' },
    { s: 1, v: 12, t: 'g:Du 1er au 6 décembre | g:Du 26 au 29 novembre | g:Du 20 juin au 23 juin | ' +
      'g:Du 25 août au 5 septembre | g:Origine Espagne | g:Origine Pays-Bas' }
  ];

  function parseItems(str) {
    return str.split('|').map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
      var m = /^([ragwR]):\s*/.exec(s), col = 1, inv = false;
      if (m) { if (m[1] === 'R') { inv = true; col = 1; } else col = CODE[m[1]]; s = s.slice(m[0].length); }
      return { text: s.toUpperCase(), col: col, inv: inv };
    });
  }
  function plain(items) { return items.map(function (i) { return i.text; }).join(' · '); }

  /* rasterise a list of items into a looping strip: Uint8Array(CELL * w) of palette indices */
  function raster(items) {
    var cols = [];   // each column: array of CELL values
    function blank(n, fill) { for (var k = 0; k < n; k++) { var a = new Array(CELL); for (var y = 0; y < CELL; y++) a[y] = fill || 0; cols.push(a); } }
    function put(ch, col, inv) {
      var g = glyph(ch);
      for (var x = 0; x < g.w; x++) {
        var a = new Array(CELL);
        for (var y = 0; y < CELL; y++) {
          var on = (g.rows[y] >> (g.w - 1 - x)) & 1;
          a[y] = inv ? (on ? 4 : 6) : (on ? col : 0);
        }
        cols.push(a);
      }
    }
    items.forEach(function (it) {
      if (it.inv) blank(3, 6);
      for (var i = 0; i < it.text.length; i++) {
        put(it.text[i], it.col, it.inv);
        if (i < it.text.length - 1) blank(1, it.inv ? 6 : 0);
      }
      if (it.inv) blank(3, 6);
      blank(6); put('◆', 5, false); blank(6);
    });
    var w = cols.length, data = new Uint8Array(CELL * w);
    for (var x = 0; x < w; x++) for (var y = 0; y < CELL; y++) data[y * w + x] = cols[x][y];
    return { w: w, h: CELL, data: data };
  }
  function upscale(r, s) {
    if (s === 1) return r;
    var w = r.w * s, h = r.h * s, d = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) d[y * w + x] = r.data[((y / s) | 0) * r.w + ((x / s) | 0)];
    return { w: w, h: h, data: d };
  }

  /* ---------- environment ---------- */
  var SHOT = /[?&]shot=1\b/.test(location.search);
  var mqRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function hash(x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  function Sign(el) {
    this.el = el;
    this.big = el.getAttribute('data-size') === 'big';
    var custom = el.getAttribute('data-text');
    var defs;
    if (this.big) {
      defs = BIG.map(function (d) { return { s: d.s, v: d.v, items: parseItems(d.t) }; });
      if (custom) custom.split('||').forEach(function (t, i) { if (defs[i] && t.trim()) defs[i].items = parseItems(t); });
    } else {
      defs = [{ s: 1, v: 30, items: parseItems(custom || THIN) }];
    }
    var y = this.big ? 2 : 1, self = this;
    this.lines = defs.map(function (d, i) {
      var r = upscale(raster(d.items), d.s);
      var line = { r: r, y: y, v: d.v, off: 0, label: plain(d.items) };
      y += r.h + (i < defs.length - 1 ? 3 : 0);
      return line;
    });
    this.rows = y + (this.big ? 2 : 1);
    this.gapRows = [];
    if (this.big) for (var i = 0; i < this.lines.length - 1; i++) {
      var a = this.lines[i].y + this.lines[i].r.h; this.gapRows.push([a, a + 3]);
    }

    el.classList.add('pi-led', this.big ? 'pi-led--big' : 'pi-led--thin', 'pi-led--live');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'LED sign: ' + this.lines.map(function (l) { return l.label; }).join(' · '));
    el.innerHTML = '';
    var stage = document.createElement('div'); stage.className = 'pi-led__stage';
    this.cv = document.createElement('canvas'); this.cv.className = 'pi-led__px';
    this.bl = document.createElement('canvas'); this.bl.className = 'pi-led__bloom';
    this.cv.setAttribute('aria-hidden', 'true'); this.bl.setAttribute('aria-hidden', 'true');
    stage.appendChild(this.bl); stage.appendChild(this.cv);
    el.appendChild(stage);
    if (this.big) { var glass = document.createElement('div'); glass.className = 'pi-led__glass'; el.appendChild(glass); }
    this.stage = stage;
    this.ctx = this.cv.getContext('2d');
    this.bctx = this.bl.getContext('2d');
    this.visible = false; this.raf = 0; this.last = 0;

    this.layout();
    if (window.ResizeObserver) new ResizeObserver(function () { self.layout(); }).observe(el);
    else window.addEventListener('resize', function () { self.layout(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { self.visible = e.isIntersecting; self.kick(); }); },
        { rootMargin: '80px 0px' }).observe(el);
    }
    // rect check: backs up IntersectionObserver in contexts that never deliver it
    var check = function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
      var v = r.bottom > -80 && r.top < vh + 80;
      if (v !== self.visible) { self.visible = v; self.kick(); }
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
    document.addEventListener('visibilitychange', function () { self.kick(); });
    if (mqRM.addEventListener) mqRM.addEventListener('change', function () { self.kick(); });
    this.kick();
  }

  Sign.prototype.layout = function () {
    var el = this.el, W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    var padY = this.big ? Math.max(8, Math.round(H * 0.045)) : 0;
    var p = Math.max(2, Math.floor((H - padY * 2) / this.rows));
    var cols = this.big ? Math.floor((W - padY * 2) / p) : Math.ceil(W / p) + 1;
    this.p = p; this.cols = cols;
    var cw = cols * p, ch = this.rows * p;
    el.style.setProperty('--pi-led-p', p + 'px');
    [this.cv, this.bl].forEach(function (c) { c.width = cols; c.height = this.rows; c.style.width = cw + 'px'; c.style.height = ch + 'px'; }, this);
    this.stage.style.width = cw + 'px'; this.stage.style.height = ch + 'px';
    this.img = this.ctx.createImageData(cols, this.rows);
    this.bimg = this.bctx.createImageData(cols, this.rows);
    // per-LED brightness spread: physical LEDs are never perfectly even
    this.gain = new Float32Array(cols * this.rows);
    for (var y = 0; y < this.rows; y++) for (var x = 0; x < cols; x++) this.gain[y * cols + x] = 0.84 + 0.16 * hash(x, y);
    this.drawn = null;
    this.draw(true);
  };

  Sign.prototype.draw = function (force) {
    if (!this.img) return;
    var key = this.lines.map(function (l) { return Math.floor(l.off); }).join(',');
    if (!force && key === this.drawn) return;
    this.drawn = key;
    var cols = this.cols, R = this.rows, d = this.img.data, b = this.bimg.data, gain = this.gain;
    var lineAt = new Array(R), gap = new Uint8Array(R);
    this.lines.forEach(function (l) { for (var y = 0; y < l.r.h; y++) lineAt[l.y + y] = l; });
    this.gapRows.forEach(function (g) { for (var y = g[0]; y < g[1]; y++) gap[y] = 1; });
    for (var y = 0; y < R; y++) {
      var l = lineAt[y], ly = l ? y - l.y : 0, start = l ? (((Math.floor(l.off)) % l.r.w) + l.r.w) % l.r.w : 0;
      for (var x = 0; x < cols; x++) {
        var i = (y * cols + x) * 4, v = 0;
        if (gap[y]) { d[i + 3] = 0; b[i + 3] = 0; continue; }
        if (l) { var sx = start + x; if (sx >= l.r.w) sx -= l.r.w; if (sx >= l.r.w) sx %= l.r.w; v = l.r.data[ly * l.r.w + sx]; }
        var g = gain[y * cols + x];
        if (v) {
          var c = PAL[v];
          d[i] = c[0] * g; d[i + 1] = c[1] * g; d[i + 2] = c[2] * g; d[i + 3] = 255;
          b[i] = c[0]; b[i + 1] = c[1]; b[i + 2] = c[2]; b[i + 3] = v === 5 ? 60 : v === 6 ? 120 : 255;
        } else {
          d[i] = OFF[0] * g; d[i + 1] = OFF[1] * g; d[i + 2] = OFF[2] * g; d[i + 3] = 255;
          b[i + 3] = 0;
        }
      }
    }
    this.ctx.putImageData(this.img, 0, 0);
    this.bctx.putImageData(this.bimg, 0, 0);
  };

  Sign.prototype.kick = function () {
    var run = this.visible && !document.hidden && !mqRM.matches && !SHOT;
    var self = this;
    if (run && !this.raf) {
      this.last = 0;
      var tick = function (t) {
        if (!(self.visible && !document.hidden && !mqRM.matches)) { self.raf = 0; return; }
        var dt = self.last ? Math.min(0.1, (t - self.last) / 1000) : 0; self.last = t;
        self.lines.forEach(function (l) { l.off += l.v * dt; if (Math.abs(l.off) > l.r.w * 1000) l.off = 0; });
        self.draw(false);
        self.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }
    if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (!run && mqRM.matches) { this.lines.forEach(function (l) { l.off = 0; }); this.draw(true); }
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
