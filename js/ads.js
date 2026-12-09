/* Pro-Inter case · device: ads vs plan  (data-pi="ads")
   Recodes img/prointer_m08-ads_08_ads-vs-plan.webp as an animated bar chart on dark.
   Same rows, values and source line as the image; nothing added.
   Motion: plan marks drop in, bars grow on a spring with a highlight sweep, multiples roll up
   like odometer reels, the 13.9x break mark opens; hovering a row brings its plan/actual forward.
   Optional: data-head="off" hides the chart's own eyebrow + title (when the page already sets them). */
(function () {
  'use strict';
  var NS = 'ads';
  var SHOT = /[?&]shot=1\b/.test(location.search);
  var mqRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var SCALE = 4.6;        // multiples shown across the bar area
  var BREAK_AT = 4.0;     // longer bars are drawn broken at this length (as in the source chart)
  var ROWS = [
    { mo: 'Jul', name: 'Meta · traffic clicks', plan: '250', act: '640', m: 2.6 },
    { mo: 'Aug', name: 'Meta · traffic clicks', plan: '250', act: '3,468', m: 13.9 },
    { mo: 'Aug', name: 'Meta · reach', plan: '45,455', act: '77,888', m: 1.7 },
    { mo: 'Nov', name: 'Meta · profile visits', plan: '667', act: '1,041', m: 1.6 }
  ];
  var SOURCE = 'Source: Pro-Inter Hautepierre monthly digital reports (Meta Ads), Jul–Nov 2026';
  var REEL = '';
  for (var c = 0; c < 4; c++) for (var d = 0; d < 10; d++) REEL += '<span>' + d + '</span>';

  function fmt(v) { return v.toFixed(1) + 'x'; }
  function still() { return SHOT || mqRM.matches; }
  /* damped spring: 0 -> ~1.10 -> 1 over p in [0,1] */
  function spring(p) { return p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-7 * p) * Math.cos(9.5 * p); }
  function easeOut(p) { return p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(1 - p, 3); }

  /* odometer markup for "13.9x": a reel per digit; lower digits spin more turns */
  function odo(m) {
    var s = m.toFixed(1), digits = s.replace('.', '').length, j = 0, h = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === '.') { h += '<span class="pi-ads__pt">.</span>'; continue; }
      var turns = digits - j; j++;
      h += '<span class="pi-ads__dg" data-to="' + (turns * 10 + (+ch)) + '"><span class="pi-ads__sz">' + ch + '</span><span class="pi-ads__reel">' + REEL + '</span></span>';
    }
    return h + '<span class="pi-ads__x">x</span>';
  }

  function Chart(el) {
    var self = this;
    this.el = el;
    var head = el.getAttribute('data-head') !== 'off';
    var h = '';
    if (head) {
      h += '<p class="pi-ads__eyebrow">Monthly ad reports · Hautepierre · 2026</p>';
      h += '<p class="pi-ads__title">Where the ads <span class="pi-ads__light">beat the plan</span></p>';
    }
    h += '<p class="pi-ads__legend"><span class="pi-ads__dash" aria-hidden="true"></span>Plan = 1x</p>';
    h += '<ol class="pi-ads__rows">';
    ROWS.forEach(function (r, i) {
      var L = Math.min(r.m, BREAK_AT), broken = r.m > BREAK_AT;
      h += '<li class="pi-ads__row" style="--i:' + i + ';--len:' + (L / SCALE) + ';--plan:' + (1 / SCALE) + '">' +
        '<span class="pi-ads__mo" aria-hidden="true">' + r.mo + '</span>' +
        '<span class="pi-ads__lab" aria-hidden="true"><span class="pi-ads__name">' + r.name + '</span>' +
        '<span class="pi-ads__sub">plan <b class="pi-ads__n">' + r.plan + '</b> · actual <b class="pi-ads__n pi-ads__n--act">' + r.act + '</b></span></span>' +
        '<span class="pi-ads__track" aria-hidden="true"><span class="pi-ads__plan"></span>' +
        '<span class="pi-ads__barw"><span class="pi-ads__bar' + (broken ? ' pi-ads__bar--broken' : '') + '"></span>' +
        (broken ? '<span class="pi-ads__brk"></span>' : '') +
        '<span class="pi-ads__val">' + odo(r.m) + '</span></span></span>' +
        '<span class="pi-ads__sr">' + r.mo + ', ' + r.name + ', plan ' + r.plan + ', actual ' + r.act + ': ' + fmt(r.m) + ' the plan</span>' +
        '</li>';
    });
    h += '</ol><p class="pi-ads__src">' + SOURCE + '</p>';
    el.innerHTML = h;
    el.classList.add('pi-ads');
    if (!head) el.classList.add('pi-ads--nohead');

    this.rows = Array.prototype.map.call(el.querySelectorAll('.pi-ads__row'), function (li, i) {
      return { li: li, bar: li.querySelector('.pi-ads__bar'), val: li.querySelector('.pi-ads__val'),
               barw: li.querySelector('.pi-ads__barw'), m: ROWS[i].m, L: Math.min(ROWS[i].m, BREAK_AT),
               reels: Array.prototype.map.call(li.querySelectorAll('.pi-ads__dg'), function (dg) {
                 return { el: dg.querySelector('.pi-ads__reel'), to: +dg.getAttribute('data-to') };
               }) };
    });
    // hover replays the highlight sweep on a finished bar
    this.rows.forEach(function (r) {
      r.li.addEventListener('pointerenter', function () {
        if (!r.li.classList.contains('is-grown') || still()) return;
        r.li.classList.remove('is-sweep'); void r.li.offsetWidth; r.li.classList.add('is-sweep');
      });
    });

    if (still()) { this.final(); return; }
    el.classList.add('pi-ads--armed');
    this.rows.forEach(function (r) { self.setRow(r, 0); });
    this.started = false;
    var start = function () { if (self.started) return; self.started = true; self.play(); };
    var check = function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
      if (r.bottom > 0 && r.top < vh * 0.8) start();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio >= 0.25) start(); });
      }, { threshold: [0, 0.25, 0.5] }).observe(el);
    }
    window.addEventListener('scroll', function () { if (!self.started) check(); }, { passive: true });
    requestAnimationFrame(check);
    if (mqRM.addEventListener) mqRM.addEventListener('change', function () { if (mqRM.matches) self.final(); });
  }

  Chart.prototype.setReels = function (r, q) {
    r.reels.forEach(function (rl) { rl.el.style.transform = 'translateY(' + (-rl.to * q * 1.15).toFixed(3) + 'em)'; });
  };
  /* p in [0,1]: bar grows by transform only (spring), value rides the bar end, reels roll */
  Chart.prototype.setRow = function (r, p) {
    var s = spring(p), w = r.barw.offsetWidth;
    r.bar.style.transform = 'scaleX(' + Math.max(0, s).toFixed(4) + ')';
    r.val.style.transform = 'translateX(' + ((s - 1) * w).toFixed(1) + 'px)';
    r.val.style.opacity = p > 0 ? Math.min(1, p * 6) : 0;
    this.setReels(r, easeOut(Math.min(1, p * 1.15)));
    var li = r.li;
    if (s * r.L >= 1) li.classList.add('is-past');                       // the plan mark lights when passed
    if (r.m > BREAK_AT && s >= 0.92) li.classList.add('is-brk');         // break mark opens
  };

  Chart.prototype.final = function () {
    var self = this;
    this.el.classList.remove('pi-ads--armed');
    this.el.classList.add('is-done');
    if (still()) this.el.classList.add('is-still');
    this.rows.forEach(function (r) {
      r.bar.style.transform = ''; r.val.style.transform = ''; r.val.style.opacity = '';
      self.setReels(r, 1);
      r.li.classList.add('is-past', 'is-plan', 'is-grown', 'is-brk');
    });
  };

  Chart.prototype.play = function () {
    var self = this, t0 = 0, DUR = 1600, STAG = 170, el = this.el;
    el.classList.add('is-in');
    this.rows.forEach(function (r, i) {
      setTimeout(function () { r.li.classList.add('is-plan'); }, 120 + i * STAG);   // plan mark drops in first
    });
    var tick = function (t) {
      if (!t0) t0 = t;
      var done = true;
      self.rows.forEach(function (r, i) {
        var p = (t - t0 - 420 - i * STAG) / DUR;
        if (p < 1) done = false;
        if (r.done) return;
        self.setRow(r, p);
        if (p >= 1) {
          r.done = true;
          r.bar.style.transform = ''; r.val.style.transform = ''; r.val.style.opacity = '';
          r.li.classList.add('is-grown', 'is-sweep');
        }
      });
      if (!done) requestAnimationFrame(tick);
      else el.classList.add('is-done');
    };
    requestAnimationFrame(tick);
  };

  function init(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var els = scope.matches && scope.matches('[data-pi="' + NS + '"]') ? [scope] : scope.querySelectorAll('[data-pi="' + NS + '"]');
    Array.prototype.forEach.call(els, function (el) {
      if (el.__piAds) return;
      try { el.__piAds = new Chart(el); } catch (e) { if (window.console) console.error('[pi-ads]', e); }
    });
  }
  window.piDevices = window.piDevices || {};
  window.piDevices.ads = init;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
})();
