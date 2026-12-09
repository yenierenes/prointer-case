/* Pro-Inter case · device: research loop  (data-pi="loop")
   Recodes img/prointer_m07-role_02_research-loop.webp as a live diagram: five research areas
   feed the strategy (small dots flow along the connector, then the strategy block lights), then
   the monthly loop Strategy -> Field test -> Results -> Action plan with a comet travelling it;
   each node pulses when hit, hovering a node pauses the loop there. Same words as the image. */
(function () {
  'use strict';
  var NS = 'loop';
  var SHOT = /[?&]shot=1\b/.test(location.search);
  var mqRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var SVGNS = 'http://www.w3.org/2000/svg';
  var PERIOD = 9000, TAIL = 14, TAILGAP = 5;

  var AREAS = ['Brand needs', 'Shoppers', 'Competitors', 'Alternatives', 'The future of grocery'];
  var NODES = [   // loop order
    { k: 'strategy', t: 'Strategy', d: 'We set the plan for each channel' },
    { k: 'field', t: 'Field test', d: 'Ideas go live online and in store' },
    { k: 'results', t: 'Results', d: 'Monthly reports read the data' },
    { k: 'action', t: 'Action plan', d: 'What to keep, test and grow' }
  ];
  var ARROW = '<svg viewBox="0 0 48 16" aria-hidden="true" focusable="false"><path class="pi-loop__ln" pathLength="1" d="M0 8H38" fill="none" stroke="currentColor" stroke-width="2.4"/><path class="pi-loop__tip" d="M36 1.5 47 8 36 14.5Z" fill="currentColor"/></svg>';

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function still() { return SHOT || mqRM.matches; }
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  /* position of node inside root, ignoring transforms (reveal states) */
  function box(node, root) {
    var x = 0, y = 0, n = node;
    while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { l: x, t: y, w: node.offsetWidth, h: node.offsetHeight };
  }

  function build(el) {
    var h = '';
    h += '<div class="pi-loop__studied">';
    h += '<p class="pi-loop__eyebrow">What we studied</p><ol class="pi-loop__areas">';
    AREAS.forEach(function (a, i) {
      h += '<li class="pi-loop__area" style="--i:' + i + '"><span class="pi-loop__num" aria-hidden="true">' + (i + 1) + '</span><span>' + esc(a) + '</span></li>';
    });
    h += '</ol></div>';
    h += '<div class="pi-loop__arrow pi-loop__arrow--in">' + ARROW + '</div>';
    h += '<div class="pi-loop__pos"><p class="pi-loop__pos-t">Position and a brand &amp; market strategy</p>' +
         '<p class="pi-loop__pos-d">A plan for every channel, online and in store</p></div>';
    h += '<div class="pi-loop__arrow pi-loop__arrow--out">' + ARROW + '</div>';
    h += '<div class="pi-loop__cycle"><svg class="pi-loop__track" aria-hidden="true" focusable="false"></svg>';
    NODES.forEach(function (n, i) {
      h += '<div class="pi-loop__node pi-loop__node--' + n.k + '" style="--i:' + i + '"><p class="pi-loop__node-t">' + n.t +
           '</p><p class="pi-loop__node-d">' + esc(n.d) + '</p></div>';
    });
    h += '<p class="pi-loop__month">Every<br>month</p></div>';
    h += '<svg class="pi-loop__flow" aria-hidden="true" focusable="false"></svg>';
    el.innerHTML = h;
  }

  function Loop(el) {
    var self = this;
    this.el = el;
    el.classList.add('pi-loop');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Research first, then a monthly loop: ' + AREAS.join(', ') +
      ' lead to a position and a brand and market strategy; then Strategy, Field test, Results, Action plan, every month.');
    build(el);
    this.cycle = el.querySelector('.pi-loop__cycle');
    this.svg = el.querySelector('.pi-loop__track');
    this.flowSvg = el.querySelector('.pi-loop__flow');
    this.pos = el.querySelector('.pi-loop__pos');
    this.nodes = Array.prototype.slice.call(el.querySelectorAll('.pi-loop__node'));
    this.areas = Array.prototype.slice.call(el.querySelectorAll('.pi-loop__area'));
    this.arrowIn = el.querySelector('.pi-loop__arrow--in');
    this.raf = 0; this.visible = false; this.started = false;
    this.clock = 0; this.last = 0; this.hover = -1; this.lit = -2; this.loopOn = false;
    this.flowT0 = -1;

    if (still()) el.classList.add('is-in', 'is-pos', 'is-loop', 'is-still');
    else el.classList.add('pi-loop--armed');

    this.layout();
    if (window.ResizeObserver) new ResizeObserver(function () { self.layout(); }).observe(el);
    else window.addEventListener('resize', function () { self.layout(); });

    // hover a node: the loop pauses there and the node lifts
    this.nodes.forEach(function (n, i) {
      n.addEventListener('pointerenter', function () { self.hover = i; n.classList.add('is-hover'); self.light(i, true); });
      n.addEventListener('pointerleave', function () { self.hover = -1; n.classList.remove('is-hover'); self.lit = -2; });
    });

    if (still()) { this.place(SHOT ? this.shotU : -1); return; }

    var check = function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
      self.visible = r.bottom > 0 && r.top < vh;
      if (self.visible && r.top < vh * 0.82) self.start();
      self.kick();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          self.visible = e.isIntersecting;
          if (e.isIntersecting && e.intersectionRatio >= 0.15) self.start();
          self.kick();
        });
      }, { threshold: [0, 0.15, 0.3] }).observe(el);
    }
    window.addEventListener('scroll', function () { if (!self.started) check(); }, { passive: true });
    requestAnimationFrame(check);
    document.addEventListener('visibilitychange', function () { self.kick(); });
    if (mqRM.addEventListener) mqRM.addEventListener('change', function () {
      if (mqRM.matches) { el.classList.add('is-in', 'is-pos', 'is-loop', 'is-still'); self.place(-1); self.flowDone(); }
      else el.classList.remove('is-still');
      self.kick();
    });
  }

  /* the arrival sequence: areas -> dots flow into the strategy -> it lights -> the loop draws -> comet */
  Loop.prototype.start = function () {
    if (this.started) return;
    this.started = true;
    var el = this.el, self = this;
    el.classList.add('is-in');
    this.flowT0 = performance.now() + 950;          // after the five areas have arrived
    setTimeout(function () { self.flowDone(); }, 950 + 1500);
  };
  Loop.prototype.flowDone = function () {
    if (this.flowFinished) return;
    this.flowFinished = true;
    var el = this.el, self = this;
    this.flowT0 = -1; this.drawFlow(-1);
    el.classList.add('is-pos');
    setTimeout(function () { el.classList.add('is-loop'); }, 260);
    setTimeout(function () { self.loopOn = true; }, still() ? 0 : 1500);
  };

  Loop.prototype.layout = function () {
    var c = this.cycle, W = c.clientWidth, H = c.clientHeight, el = this.el;
    if (!W || !H) return;
    var self = this;

    /* ---- monthly loop track through the node centres ---- */
    var pts = this.nodes.map(function (n) {
      var r = { l: n.offsetLeft, t: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
      return { x: r.l + r.w / 2, y: r.t + r.h / 2, r: r };
    });
    this.rects = pts.map(function (p) { return p.r; });
    var s = pts[0], f = pts[1], res = pts[2];
    var x0 = s.x, x1 = f.x, y0 = s.y, y1 = res.y, R = Math.min(28, (x1 - x0) / 4, (y1 - y0) / 4);
    var d = 'M' + x0 + ' ' + y0 + ' H' + (x1 - R) + ' Q' + x1 + ' ' + y0 + ' ' + x1 + ' ' + (y0 + R) +
            ' V' + (y1 - R) + ' Q' + x1 + ' ' + y1 + ' ' + (x1 - R) + ' ' + y1 +
            ' H' + (x0 + R) + ' Q' + x0 + ' ' + y1 + ' ' + x0 + ' ' + (y1 - R) + ' V' + y0;
    var t = this.svg;
    t.setAttribute('viewBox', '0 0 ' + W + ' ' + H); t.setAttribute('width', W); t.setAttribute('height', H);
    while (t.firstChild) t.removeChild(t.firstChild);
    svg('path', { d: d, 'class': 'pi-loop__path', pathLength: 1 }, t);          // drawn stroke (animated)
    this.path = svg('path', { d: d, 'class': 'pi-loop__meas' }, t);             // measuring copy
    var gx0 = s.r.l + s.r.w, gx1 = f.r.l, gy0 = s.r.t + s.r.h, gy1 = res.r.t;
    [[(gx0 + gx1) / 2 + 6, y0, 0], [x1, (gy0 + gy1) / 2 + 6, 90], [(gx0 + gx1) / 2 - 6, y1, 180], [x0, (gy0 + gy1) / 2 - 6, 270]]
      .forEach(function (hd, i) {
        svg('path', { d: 'M-7 -7 L5 0 L-7 7Z', 'class': 'pi-loop__head', style: '--i:' + i,
          transform: 'translate(' + hd[0] + ' ' + hd[1] + ') rotate(' + hd[2] + ')' }, t);
      });
    this.tail = [];
    for (var k = TAIL; k >= 1; k--) {
      var a = 1 - k / (TAIL + 1);
      this.tail.unshift(svg('circle', { r: (1.2 + 4 * a).toFixed(2), 'class': 'pi-loop__tail', style: 'opacity:' + (0.55 * a * a).toFixed(3) }, t));
    }
    this.glow = svg('circle', { r: 15, 'class': 'pi-loop__glow' }, t);
    this.dot = svg('circle', { r: 6, 'class': 'pi-loop__dot' }, t);
    this.len = this.path.getTotalLength();
    this.shotU = ((gx0 + gx1) / 2 - 10 - x0) / this.len;
    var mo = c.querySelector('.pi-loop__month');      // centre "Every month" in the cross of the gaps
    mo.style.left = (gx0 + gx1) / 2 + 'px'; mo.style.top = (gy0 + gy1) / 2 + 'px';

    /* ---- the five inputs: curves from each area into the strategy block ---- */
    var fs = this.flowSvg, EW = el.clientWidth, EH = el.clientHeight;
    fs.setAttribute('viewBox', '0 0 ' + EW + ' ' + EH); fs.setAttribute('width', EW); fs.setAttribute('height', EH);
    while (fs.firstChild) fs.removeChild(fs.firstChild);
    var ai = box(this.arrowIn, el), pb = box(this.pos, el);
    var stacked = ai.t > box(this.areas[this.areas.length - 1], el).t;
    var m, e;
    if (stacked) { m = { x: ai.l + ai.w / 2, y: ai.t + 2 }; e = { x: pb.l + pb.w / 2, y: pb.t + 6 }; }
    else { m = { x: ai.l + 2, y: ai.t + ai.h / 2 }; e = { x: pb.l + 6, y: ai.t + ai.h / 2 }; }
    var lastB = box(this.areas[this.areas.length - 1], el), yb = lastB.t + lastB.h + 4;
    this.flows = this.areas.map(function (ar) {
      var b = box(ar, el), sx = b.l + b.w - 16, sy = b.t + b.h / 2, dd;
      // stacked: run down the empty right end of the list (clear of the labels), then into the arrow
      if (stacked) dd = 'M' + sx + ' ' + sy + ' V' + yb + ' C' + sx + ' ' + (yb + (m.y - yb) * 0.7) + ' ' + m.x + ' ' + (m.y - (m.y - yb) * 0.5) + ' ' + m.x + ' ' + m.y + ' L' + e.x + ' ' + e.y;
      else dd = 'M' + sx + ' ' + sy + ' C' + (sx + (m.x - sx) * 0.7) + ' ' + sy + ' ' + (m.x - 20) + ' ' + m.y + ' ' + m.x + ' ' + m.y + ' L' + e.x + ' ' + e.y;
      var p = svg('path', { d: dd, 'class': 'pi-loop__fpath' }, fs);
      var dots = [0, 1, 2].map(function (j) { return svg('circle', { r: [3.6, 2.6, 1.8][j], 'class': 'pi-loop__fdot', style: 'opacity:0' }, fs); });
      return { p: p, len: p.getTotalLength(), dots: dots };
    });

    this.place(this.lastU == null ? (SHOT ? this.shotU : -1) : this.lastU);
  };

  /* inputs flowing: each area sends a dot, staggered; ends at the strategy block */
  Loop.prototype.drawFlow = function (t) {
    if (!this.flows) return;
    var t0 = this.flowT0;
    this.flows.forEach(function (fl, i) {
      var p = t0 < 0 ? -1 : (t - t0 - i * 110) / 1000;
      fl.dots.forEach(function (dt, j) {
        var q = p - j * 0.035;
        if (q <= 0 || q >= 1) { dt.style.opacity = 0; return; }
        var e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        var pt = fl.p.getPointAtLength(e * fl.len);
        dt.setAttribute('cx', pt.x); dt.setAttribute('cy', pt.y);
        dt.style.opacity = (q > 0.9 ? (1 - q) * 10 : 1) * (1 - j * 0.3);
      });
    });
  };

  /* u in [0,1) along the loop; -1 hides the dot */
  Loop.prototype.place = function (u) {
    this.lastU = u;
    if (!this.path) return;
    var vis = u >= 0;
    this.dot.style.opacity = vis ? '' : 0; this.glow.style.opacity = vis ? '' : 0;
    this.tail.forEach(function (c) { c.style.display = vis ? '' : 'none'; });
    if (!vis) { if (this.hover < 0) this.light(-1); return; }
    var L = u * this.len, p = this.path.getPointAtLength(L), len = this.len, path = this.path;
    this.dot.setAttribute('cx', p.x); this.dot.setAttribute('cy', p.y);
    this.glow.setAttribute('cx', p.x); this.glow.setAttribute('cy', p.y);
    this.tail.forEach(function (c, k) {
      var q = path.getPointAtLength(((L - (k + 1) * TAILGAP) % len + len) % len);
      c.setAttribute('cx', q.x); c.setAttribute('cy', q.y);
    });
    if (this.hover >= 0) return;
    var hit = -1;
    this.rects.forEach(function (r, i) { if (p.x >= r.l && p.x <= r.l + r.w && p.y >= r.t && p.y <= r.t + r.h) hit = i; });
    this.light(hit);
  };
  Loop.prototype.light = function (i, quiet) {
    if (i === this.lit) return;
    this.lit = i;
    this.nodes.forEach(function (n, k) {
      n.classList.toggle('is-lit', k === i);
      if (k === i && !quiet && !still()) { n.classList.remove('is-pulse'); void n.offsetWidth; n.classList.add('is-pulse'); }
    });
  };

  Loop.prototype.kick = function () {
    var self = this;
    var run = this.started && this.visible && !document.hidden && !still();
    if (run && !this.raf) {
      this.last = 0;
      var tick = function (t) {
        if (!(self.started && self.visible && !document.hidden && !still())) { self.raf = 0; return; }
        var dt = self.last ? Math.min(100, t - self.last) : 0; self.last = t;
        if (self.flowT0 >= 0) self.drawFlow(t);
        if (self.loopOn) {
          if (self.hover < 0) self.clock += dt;         // hovering a node holds the loop
          self.place((self.clock % PERIOD) / PERIOD);
        }
        self.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    } else if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  };

  function init(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var els = scope.matches && scope.matches('[data-pi="' + NS + '"]') ? [scope] : scope.querySelectorAll('[data-pi="' + NS + '"]');
    Array.prototype.forEach.call(els, function (el) {
      if (el.__piLoop) return;
      try { el.__piLoop = new Loop(el); } catch (e) { if (window.console) console.error('[pi-loop]', e); }
    });
  }
  window.piDevices = window.piDevices || {};
  window.piDevices.loop = init;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
})();
