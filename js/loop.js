/* Pro-Inter case · device: research loop  (data-pi="loop")
   Recodes img/prointer_m07-role_02_research-loop.webp as a live diagram: five research areas
   feed the strategy, then a monthly loop Strategy -> Field test -> Results -> Action plan with a
   dot travelling the loop. Same words as the image. */
(function () {
  'use strict';
  var NS = 'loop';
  var SHOT = /[?&]shot=1\b/.test(location.search);
  var mqRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var SVGNS = 'http://www.w3.org/2000/svg';

  var AREAS = ['Brand needs', 'Shoppers', 'Competitors', 'Alternatives', 'The future of grocery'];
  var NODES = [   // loop order
    { k: 'strategy', t: 'Strategy', d: 'We set the plan for each channel' },
    { k: 'field', t: 'Field test', d: 'Ideas go live online and in store' },
    { k: 'results', t: 'Results', d: 'Monthly reports read the data' },
    { k: 'action', t: 'Action plan', d: 'What to keep, test and grow' }
  ];
  var ARROW = '<svg viewBox="0 0 48 16" aria-hidden="true" focusable="false"><path d="M0 8H38" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M36 1.5 47 8 36 14.5Z" fill="currentColor"/></svg>';

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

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
    this.nodes = Array.prototype.slice.call(el.querySelectorAll('.pi-loop__node'));
    this.t0 = 0; this.raf = 0; this.visible = false; this.started = false;

    var still = SHOT || mqRM.matches;
    if (still) el.classList.add('is-in', 'is-still');
    else el.classList.add('pi-loop--armed');

    this.layout();
    if (window.ResizeObserver) new ResizeObserver(function () { self.layout(); }).observe(this.cycle);
    else window.addEventListener('resize', function () { self.layout(); });

    if (still) { if (SHOT) this.place(this.shotU); return; }

    var start = function () {
      if (self.started) return;
      self.started = true;
      el.classList.add('is-in');
      self.delay = performance.now() + 1500;   // dot starts once the loop has arrived
    };
    // rect check: backs up IntersectionObserver (some embedded/headless contexts never deliver it)
    var check = function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
      self.visible = r.bottom > 0 && r.top < vh;
      if (self.visible && r.top < vh * 0.85) start();
      self.kick();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          self.visible = e.isIntersecting;
          if (e.isIntersecting && e.intersectionRatio >= 0.15) start();
          self.kick();
        });
      }, { threshold: [0, 0.15, 0.3] }).observe(el);
    }
    window.addEventListener('scroll', function () { if (!self.started) check(); }, { passive: true });
    requestAnimationFrame(check);
    document.addEventListener('visibilitychange', function () { self.kick(); });
    if (mqRM.addEventListener) mqRM.addEventListener('change', function () {
      if (mqRM.matches) { el.classList.add('is-in', 'is-still'); self.place(-1); }
      else el.classList.remove('is-still');
      self.kick();
    });
  }

  /* track through the four node centres, drawn in the gaps between them */
  Loop.prototype.layout = function () {
    var c = this.cycle, W = c.clientWidth, H = c.clientHeight;
    if (!W || !H) return;
    // offset metrics ignore the reveal transforms, so the track is right even mid-animation
    var pts = this.nodes.map(function (n) {
      var r = { l: n.offsetLeft, t: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
      return { x: r.l + r.w / 2, y: r.t + r.h / 2, r: r };
    });
    this.rects = pts.map(function (p) { return p.r; });
    var s = pts[0], f = pts[1], res = pts[2], a = pts[3];
    var x0 = s.x, x1 = f.x, y0 = s.y, y1 = res.y, R = Math.min(28, (x1 - x0) / 4, (y1 - y0) / 4);
    var d = 'M' + x0 + ' ' + y0 + ' H' + (x1 - R) + ' Q' + x1 + ' ' + y0 + ' ' + x1 + ' ' + (y0 + R) +
            ' V' + (y1 - R) + ' Q' + x1 + ' ' + y1 + ' ' + (x1 - R) + ' ' + y1 +
            ' H' + (x0 + R) + ' Q' + x0 + ' ' + y1 + ' ' + x0 + ' ' + (y1 - R) + ' V' + y0;
    var svg = this.svg;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', d); path.setAttribute('class', 'pi-loop__path');
    svg.appendChild(path);
    // arrowheads at the middle of each gap, pointing along the loop
    var gx0 = s.r.l + s.r.w, gx1 = f.r.l, gy0 = s.r.t + s.r.h, gy1 = res.r.t;
    var heads = [
      [(gx0 + gx1) / 2 + 6, y0, 0], [x1, (gy0 + gy1) / 2 + 6, 90],
      [(gx0 + gx1) / 2 - 6, y1, 180], [x0, (gy0 + gy1) / 2 - 6, 270]
    ];
    heads.forEach(function (hd) {
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', 'M-7 -7 L5 0 L-7 7Z');
      p.setAttribute('class', 'pi-loop__head');
      p.setAttribute('transform', 'translate(' + hd[0] + ' ' + hd[1] + ') rotate(' + hd[2] + ')');
      svg.appendChild(p);
    });
    var glow = document.createElementNS(SVGNS, 'circle');
    glow.setAttribute('r', 14); glow.setAttribute('class', 'pi-loop__glow');
    var dot = document.createElementNS(SVGNS, 'circle');
    dot.setAttribute('r', 6); dot.setAttribute('class', 'pi-loop__dot');
    svg.appendChild(glow); svg.appendChild(dot);
    this.path = path; this.dot = dot; this.glow = glow; this.len = path.getTotalLength();
    // representative still: the dot halfway between Strategy and Field test
    this.shotU = ((gx0 + gx1) / 2 - 10 - x0) / this.len;
    this.place(this.lastU == null || this.lastU === 'shot' ? (SHOT ? this.shotU : -1) : this.lastU);
  };

  /* u in [0,1) along the loop; -1 hides the dot */
  Loop.prototype.place = function (u) {
    this.lastU = u;
    if (!this.path) return;
    if (u < 0) { this.dot.style.opacity = 0; this.glow.style.opacity = 0; this.light(-1); return; }
    var p = this.path.getPointAtLength(u * this.len);
    this.dot.setAttribute('cx', p.x); this.dot.setAttribute('cy', p.y);
    this.glow.setAttribute('cx', p.x); this.glow.setAttribute('cy', p.y);
    this.dot.style.opacity = ''; this.glow.style.opacity = '';
    var hit = -1;
    this.rects.forEach(function (r, i) { if (p.x >= r.l && p.x <= r.l + r.w && p.y >= r.t && p.y <= r.t + r.h) hit = i; });
    this.light(hit);
  };
  Loop.prototype.light = function (i) {
    if (i === this.lit) return;
    this.lit = i;
    this.nodes.forEach(function (n, k) { n.classList.toggle('is-lit', k === i); });
  };

  Loop.prototype.kick = function () {
    var self = this, PERIOD = 9000;
    var run = this.started && this.visible && !document.hidden && !mqRM.matches;
    if (run && !this.raf) {
      var tick = function (t) {
        if (!(self.started && self.visible && !document.hidden && !mqRM.matches)) { self.raf = 0; return; }
        if (t >= self.delay) {
          if (!self.t0) self.t0 = t - (self.lastU > 0 ? self.lastU * PERIOD : 0);
          self.place(((t - self.t0) % PERIOD) / PERIOD);
        }
        self.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    } else if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; this.t0 = 0; }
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
