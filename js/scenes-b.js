/* Pro-Inter case page — scenes B (05 In-Store, 06 Print, 07 Pack).
   Reveals: [data-sb] gets .sb-on when it enters the view (only while html.anim; otherwise CSS shows the final state).
   Scroll-linked: the counter band drifts across on desktop, through the page's single frame loop (PI.onFrame).
   Live: the film list highlights one kind of film at a time while it is in view. */
(function () {
  'use strict';
  function init() {
    var doc = document, root = doc.documentElement;
    var anim = root.classList.contains('anim');
    var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

    /* ---------- reveals ---------- */
    var hooks = $$('[data-sb]');
    if (!anim || !('IntersectionObserver' in window)) {
      hooks.forEach(function (el) { el.classList.add('sb-on'); });
    } else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('sb-on'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
      hooks.forEach(function (el) { io.observe(el); });
    }

    /* ---------- the film list: one kind of film at a time ---------- */
    $$('.sb-films__list').forEach(function (list) {
      var items = $$('li', list);
      items.forEach(function (li, i) { li.style.setProperty('--i', i); });
      if (!anim || !items.length || !('IntersectionObserver' in window)) return;
      var dwell = 2600, cur = -1, timer = 0, visible = false;
      list.style.setProperty('--sb-dwell', dwell + 'ms');
      function step() {
        if (cur >= 0) items[cur].classList.remove('is-on');
        cur = (cur + 1) % items.length;
        void items[cur].offsetWidth;
        items[cur].classList.add('is-on');
        timer = setTimeout(step, dwell);
      }
      new IntersectionObserver(function (es) {
        var v = es[0].isIntersecting;
        if (v === visible) return;
        visible = v;
        clearTimeout(timer);
        if (v) timer = setTimeout(step, cur < 0 ? 900 : 300);
      }, { threshold: 0.4 }).observe(list);
    });

    /* ---------- the counter band drifts across with the scroll (desktop, motion on) ---------- */
    var views = $$('.sb-band__view');
    if (anim && views.length) {
      var mq = window.matchMedia ? matchMedia('(min-width: 861px)') : { matches: true };
      var bands = views.map(function (v) { return { v: v, t: v.querySelector('.sb-band__track'), x: null, max: 0 }; });
      var measure = function () {
        bands.forEach(function (b) {
          var on = mq.matches;
          b.v.classList.toggle('sb-drift', on);
          if (!on) { b.t.style.transform = ''; b.x = null; return; }
          var cs = getComputedStyle(b.v);
          var pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
          b.max = Math.max(0, b.t.offsetWidth + pad - b.v.clientWidth);
        });
      };
      var frame = function (st) {
        if (!mq.matches) return false;
        bands.forEach(function (b) {
          var r = b.v.getBoundingClientRect();
          if (r.bottom < -200 || r.top > st.vh + 200) return;
          /* 0 when the band's top meets the lower 85% line, 1 when its bottom reaches the upper 15% */
          var p = (st.vh * 0.85 - r.top) / (st.vh * 0.7 + r.height);
          p = Math.min(1, Math.max(0, p));
          p = p * p * (3 - 2 * p);
          var x = Math.round(-p * b.max * 10) / 10;
          if (x !== b.x) { b.x = x; b.t.style.transform = 'translate3d(' + x + 'px,0,0)'; }
        });
        return false;
      };
      measure();
      window.addEventListener('resize', function () { measure(); if (window.PI && PI.kick) PI.kick(); });
      bands.forEach(function (b) { var im = b.t.querySelector('img'); if (im && !im.complete) im.addEventListener('load', function () { measure(); if (window.PI && PI.kick) PI.kick(); }); });
      if (window.PI && PI.onFrame) PI.onFrame(frame);
      else {
        var tick = false;
        var run = function () { tick = false; frame({ vh: window.innerHeight }); };
        window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
        run();
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
