/* Pro-Inter case page — reveal engine, hero sweep, scroll loop.
   Vanilla, no libraries. Devices (led, loop, ads, campaign, journey, prices) initialise themselves. */
(function () {
  'use strict';
  window.__piPage = 1;

  /* screenshot helper: ?shot=1&from=12000 shifts the page up (for tall full-page captures) */
  try {
    var mFrom = /[?&]from=(\d+)/.exec(location.search);
    if (mFrom && document.documentElement.classList.contains('is-shot')) document.documentElement.style.marginTop = (-parseInt(mFrom[1], 10)) + 'px';
    var mHide = /[?&]hide=(\w+)/.exec(location.search);
    if (mHide) { var hs = document.createElement('style'); hs.textContent = '[data-pi="' + mHide[1] + '"]{display:none!important}'; document.head.appendChild(hs); }
  } catch (e) {}

  var doc = document, root = doc.documentElement;
  var anim = root.classList.contains('anim');
  var shot = root.classList.contains('is-shot');

  if (shot) Array.prototype.forEach.call(doc.querySelectorAll('img[loading="lazy"]'), function (im) { im.loading = 'eager'; });

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---------- mask-rise headings: split into measured lines ---------- */
  function splitHeading(h) {
    if (!h.__src) h.__src = h.innerHTML;
    else h.innerHTML = h.__src;
    // words are lists of parts; a new word starts only after whitespace (so "#" + "prointercase" stays glued)
    var words = [], cur = null;
    function addPart(t, lt) { if (!cur) { cur = { parts: [] }; words.push(cur); } cur.parts.push({ t: t, lt: lt }); }
    (function walk(node, lt) {
      Array.prototype.forEach.call(node.childNodes, function (n) {
        if (n.nodeType === 3) {
          n.textContent.split(/([ \t\n\r]+)/).forEach(function (w) {
            if (!w) return;
            if (/^[ \t\n\r]+$/.test(w)) { cur = null; return; }
            addPart(w, lt);
          });
        } else if (n.nodeType === 1 && n.tagName === 'BR') {
          words.push({ br: true }); cur = null;
        } else if (n.nodeType === 1) {
          walk(n, lt || n.classList.contains('lt'));
        }
      });
    })(h, false);
    h.innerHTML = '';
    var spans = [], wi = 0;
    words.forEach(function (w, i) {
      if (w.br) { h.appendChild(doc.createElement('br')); return; }
      var s = doc.createElement('span');
      s.className = 'w';
      s.style.setProperty('--wi', wi++);
      w.parts.forEach(function (p) {
        if (p.lt) { var e = doc.createElement('span'); e.className = 'lt'; e.textContent = p.t; s.appendChild(e); }
        else s.appendChild(doc.createTextNode(p.t));
      });
      h.appendChild(s);
      if (i < words.length - 1 && !(words[i + 1] && words[i + 1].br) && !w.br) h.appendChild(doc.createTextNode(' '));
      spans.push(s);
    });
    // group by line
    var lines = [], top = null;
    spans.forEach(function (s) {
      var t = s.offsetTop;
      if (top === null || Math.abs(t - top) > 4) { lines.push([]); top = t; }
      lines[lines.length - 1].push(s);
    });
    h.innerHTML = '';
    lines.forEach(function (ws, li) {
      var ln = doc.createElement('span'); ln.className = 'ln';
      var inner = doc.createElement('span'); inner.className = 'ln-i'; inner.style.setProperty('--i', li);
      ws.forEach(function (w, wi) { inner.appendChild(w); if (wi < ws.length - 1) inner.appendChild(doc.createTextNode(' ')); });
      ln.appendChild(inner); h.appendChild(ln);
    });
    h.classList.add('is-split');
  }

  /* ---------- fit the sign-off hashtag to its container ---------- */
  var tag = doc.querySelector('.hashtag');
  function fitTag() {
    if (!tag) return;
    tag.style.fontSize = '';
    var probe = doc.createElement('span');
    probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit';
    probe.textContent = tag.textContent.replace(/\s+/g, '');
    tag.appendChild(probe);
    var avail = tag.clientWidth, w = probe.getBoundingClientRect().width;
    probe.parentNode.removeChild(probe);
    if (avail && w) {
      var fs = parseFloat(getComputedStyle(tag).fontSize) * (avail / w) * 0.99;
      tag.style.fontSize = Math.min(fs, 260).toFixed(2) + 'px';
    }
  }

  var heads = $$('[data-split]');
  function splitAll() { if (!anim) return; heads.forEach(splitHeading); }

  /* ---------- stagger indices ---------- */
  $$('[data-stagger]').forEach(function (el) {
    Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--d', i * 90); });
  });

  /* ---------- reveal observer ---------- */
  var targets = $$('[data-rv], [data-split]').filter(function (el) { return !el.closest('.hero'); });
  if (!anim) {
    targets.forEach(function (el) { el.classList.add('in'); });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    root.classList.remove('anim'); anim = false;
  }

  /* ---------- hero: curved sweep, then title ---------- */
  var hero = doc.querySelector('.hero');
  function startHero() {
    if (!hero) return;
    var parts = $$('[data-rv], [data-split]', hero);
    if (!anim) { parts.forEach(function (el) { el.classList.add('in'); }); hero.classList.add('go'); return; }
    var intro = doc.querySelector('.fx-intro');
    void hero.offsetWidth; // commit the covered state before starting the sweep
    setTimeout(function () {
      hero.classList.add('go');
      if (intro) intro.classList.add('go');
      setTimeout(function () { parts.forEach(function (el) { el.classList.add('in'); }); }, 480);
      if (intro) setTimeout(function () { intro.classList.add('done'); }, 1400);
    }, 60);
  }

  /* fonts first, so line measurement is right */
  var started = false;
  function boot() {
    if (started) return; started = true;
    fitTag();
    splitAll();
    startHero();
  }
  if (doc.fonts && doc.fonts.ready && anim) {
    doc.fonts.ready.then(boot);
    setTimeout(boot, 1200);
  } else {
    boot();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fitTag);
  }

  /* re-split on width change (keeps revealed state) */
  var lastW = window.innerWidth, rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      if (window.innerWidth !== lastW) { lastW = window.innerWidth; fitTag(); splitAll(); }
      requestTick();
    }, 160);
  });

  /* ---------- hero video: play only while in view ---------- */
  var vid = doc.querySelector('.hero-video');
  if (vid) {
    var reduce = root.classList.contains('rm');
    if (reduce) { vid.removeAttribute('autoplay'); try { vid.pause(); } catch (e) {} }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
          else { vid.pause(); }
        });
      }, { threshold: 0.05 }).observe(vid);
    }
  }

  /* ---------- the one rAF loop ----------
     Runs on scroll / resize / pointer kicks, and keeps running while any subscriber
     (fx.js) reports it is still settling. Subscribers: PI.onFrame(fn(state) -> bool). */
  var bar = doc.getElementById('progress');
  var topbar = doc.getElementById('topbar');
  var rail = doc.querySelector('[data-rail]');
  var railRow = rail && rail.querySelector('.rail-row');
  var pars = $$('[data-par]');
  var ticking = false, subs = [];

  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  function update(now) {
    ticking = false;
    var y = window.pageYOffset || root.scrollTop;
    var vh = window.innerHeight, vw = window.innerWidth;
    var more = false, st = { y: y, vh: vh, vw: vw, t: now || 0, anim: anim };
    for (var si = 0; si < subs.length; si++) { if (subs[si](st)) more = true; }
    if (more) requestTick();
    var max = Math.max(1, root.scrollHeight - vh);
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / max)).toFixed(4) + ')';
    if (topbar) topbar.classList.toggle('solid', y > 40);

    var motion = anim && vw > 860;
    if (railRow) {
      if (motion) {
        var r = rail.getBoundingClientRect();
        var p = (vh - r.top) / (vh + r.height);
        p = Math.min(1, Math.max(0, p));
        var dist = Math.max(0, railRow.scrollWidth - rail.clientWidth);
        railRow.style.transform = 'translate3d(' + (-dist * p).toFixed(1) + 'px,0,0)';
      } else {
        railRow.style.transform = '';
      }
    }
    pars.forEach(function (el) {
      if (!motion) { el.style.transform = ''; return; }
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var c = (r.top + r.height / 2 - vh / 2) / vh; // -1..1 around centre
      el.style.transform = 'translate3d(0,' + (c * parseFloat(el.getAttribute('data-par')) * 300).toFixed(1) + 'px,0)';
    });
  }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('load', requestTick);
  requestTick();

  /* expose state for devices that want it */
  window.PI = window.PI || {};
  window.PI.shot = shot;
  window.PI.anim = anim;
  window.PI.onFrame = function (fn) { subs.push(fn); requestTick(); };
  window.PI.kick = requestTick;
})();
