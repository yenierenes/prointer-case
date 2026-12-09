/* Pro-Inter case · device: ads vs plan  (data-pi="ads")
   Recodes img/prointer_m08-ads_08_ads-vs-plan.webp as an animated bar chart on dark.
   Same rows, values and source line as the image; nothing added.
   Optional: data-head="off" hides the chart's own eyebrow + title (when the page already sets them). */
(function () {
  'use strict';
  var NS = 'ads';
  var SHOT = /[?&]shot=1\b/.test(location.search);
  var mqRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var SCALE = 4.6;        // multiples shown across the bar area
  var BREAK_AT = 4.0;     // longer bars are drawn broken at this length (as in the source chart)
  var ROWS = [
    { mo: 'Jul', name: 'Meta · traffic clicks', sub: 'plan 250 · actual 640', m: 2.6 },
    { mo: 'Aug', name: 'Meta · traffic clicks', sub: 'plan 250 · actual 3,468', m: 13.9 },
    { mo: 'Aug', name: 'Meta · reach', sub: 'plan 45,455 · actual 77,888', m: 1.7 },
    { mo: 'Nov', name: 'Meta · profile visits', sub: 'plan 667 · actual 1,041', m: 1.6 }
  ];
  var SOURCE = 'Source: Pro-Inter Hautepierre monthly digital reports (Meta Ads), Jul–Nov 2026';

  function fmt(v) { return v.toFixed(1) + 'x'; }
  function ease(t) { return 1 - Math.pow(1 - t, 4); }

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
        '<span class="pi-ads__mo">' + r.mo + '</span>' +
        '<span class="pi-ads__lab"><span class="pi-ads__name">' + r.name + '</span><span class="pi-ads__sub">' + r.sub + '</span></span>' +
        '<span class="pi-ads__track" aria-hidden="true"><span class="pi-ads__plan"></span>' +
        '<span class="pi-ads__barw"><span class="pi-ads__bar' + (broken ? ' pi-ads__bar--broken' : '') + '"></span>' +
        '<span class="pi-ads__val">' + fmt(r.m) + '</span></span></span>' +
        '<span class="pi-ads__sr">' + r.mo + ', ' + r.name + ', ' + r.sub + ': ' + fmt(r.m) + ' the plan</span>' +
        '</li>';
    });
    h += '</ol><p class="pi-ads__src">' + SOURCE + '</p>';
    el.innerHTML = h;
    el.classList.add('pi-ads');
    if (!head) el.classList.add('pi-ads--nohead');

    this.rows = Array.prototype.map.call(el.querySelectorAll('.pi-ads__row'), function (li, i) {
      return { li: li, bar: li.querySelector('.pi-ads__bar'), val: li.querySelector('.pi-ads__val'),
               barw: li.querySelector('.pi-ads__barw'), m: ROWS[i].m, L: Math.min(ROWS[i].m, BREAK_AT) };
    });

    if (SHOT || mqRM.matches) { el.classList.add('is-done'); return; }
    el.classList.add('pi-ads--armed');
    this.set(0);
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
  }

  /* p in [0,1] per row; bars grow by transform only, the value rides the bar end and counts up */
  Chart.prototype.setRow = function (r, p) {
    var e = ease(Math.max(0, Math.min(1, p)));
    r.bar.style.transform = 'scaleX(' + e + ')';
    var w = r.barw.offsetWidth;
    r.val.style.transform = 'translateX(' + ((e - 1) * w).toFixed(1) + 'px)';
    r.val.textContent = fmt(r.m * e);
    r.val.style.opacity = p > 0 ? 1 : 0;
    // the plan mark lights once the bar passes 1x
    r.li.classList.toggle('is-past', e * r.L >= 1);
  };
  Chart.prototype.set = function (p) { var self = this; this.rows.forEach(function (r) { self.setRow(r, p); }); };

  Chart.prototype.play = function () {
    var self = this, t0 = 0, DUR = 1500, STAG = 160, el = this.el;
    el.classList.add('is-in');
    var tick = function (t) {
      if (!t0) t0 = t;
      var done = true;
      self.rows.forEach(function (r, i) {
        var p = (t - t0 - 250 - i * STAG) / DUR;
        if (p < 1) done = false;
        self.setRow(r, p);
      });
      if (!done) requestAnimationFrame(tick);
      else { self.rows.forEach(function (r) { r.bar.style.transform = ''; r.val.style.transform = ''; r.val.style.opacity = ''; r.val.textContent = fmt(r.m); }); el.classList.add('is-done'); }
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
