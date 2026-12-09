/* Pro-Inter case page — effects layer (restrained).
   Runs only under html.anim (JS on, no ?shot=1, no reduced motion). Per-frame work runs inside page.js's
   single rAF loop via PI.onFrame(). Exposes the smoothed scroll velocity as window.PI_FX.vel and --vel on <html>. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  window.PI_FX = { vel: 0 };
  if (!root.classList.contains('anim') || !window.PI || !window.PI.onFrame) return;
  root.classList.add('fx');

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  var kick = window.PI.kick;
  var mqPtr = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  var ptr = mqPtr.matches && window.innerWidth > 860;
  if (ptr) root.classList.add('fx-ptr');

  /* ---------- the one LED resolve: the LED legibility test board ---------- */
  var ledImg = doc.querySelector('.instore-test img');
  if (ledImg) {
    var box = ledImg.closest('[data-rv]');
    ledImg.classList.add('fx-led', 'fx-wait');
    var go = function () {
      requestAnimationFrame(function () { requestAnimationFrame(function () { ledImg.classList.remove('fx-wait'); }); });
      setTimeout(function () { ledImg.classList.add('fx-done'); }, 900);
    };
    if (!box || box.classList.contains('in')) go();
    else new MutationObserver(function (m, obs) { if (box.classList.contains('in')) { obs.disconnect(); go(); } })
      .observe(box, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- text fills: insight + challenge lines ---------- */
  var insight = doc.querySelector('.insight'), insWords = [];
  var chLines = $$('.ch-list li').map(function (li) {
    var txt = li.children[1], num = li.querySelector('.ch-n');
    var words = txt.textContent.trim().split(/\s+/);
    txt.textContent = '';
    var spans = words.map(function (w, i) {
      var s = doc.createElement('span'); s.className = 'fw'; s.textContent = w; s.style.opacity = '.2';
      txt.appendChild(s); if (i < words.length - 1) txt.appendChild(doc.createTextNode(' '));
      return s;
    });
    var final = num ? num.textContent : '';
    if (num) num.textContent = '00';
    return { li: li, spans: spans, num: num, final: final, ticked: 0 };
  });
  function fillWords(spans, p, lo) {
    var n = spans.length;
    for (var i = 0; i < n; i++) {
      var o = lo + (1 - lo) * clamp(p * n - i, 0, 1);
      if (spans[i].__o === undefined || Math.abs(spans[i].__o - o) > 0.01) { spans[i].__o = o; spans[i].style.opacity = o.toFixed(3); }
    }
  }

  /* ---------- #prointercase: letters arrive with a brief LED flicker ---------- */
  var tag = doc.querySelector('.hashtag[data-fx="flicker"]');
  if (tag) {
    var ci = 0;
    Array.prototype.slice.call(tag.childNodes).forEach(function (n) {
      var holder = n.nodeType === 1 ? n : null, frag = doc.createDocumentFragment();
      n.textContent.split('').forEach(function (ch) {
        var s = doc.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--ci', ci++); frag.appendChild(s);
      });
      if (holder) { holder.textContent = ''; holder.appendChild(frag); } else { tag.replaceChild(frag, n); }
    });
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { tag.classList.add('fx-on'); tio.disconnect(); } });
    }, { rootMargin: '0px 0px -15% 0px', threshold: 0.4 });
    tio.observe(tag);
  }

  /* ---------- pointer: dot / labelled disc, tilt + glare on every piece of work, magnetic CTAs, fan drag ---------- */
  var P = { x: 0, y: 0, in: false, label: '' };
  var cursor, cLabel, cx = 0, cy = 0, started = false, tilts = [], magnets = [], fan = doc.querySelector('.fan');
  if (ptr) {
    cursor = doc.createElement('div'); cursor.className = 'fx-cursor is-hidden'; cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<div class="fx-cursor__disc"><span class="fx-cursor__label"></span></div>';
    doc.body.appendChild(cursor); cLabel = cursor.firstChild.firstChild;

    if (fan) fan.setAttribute('data-cursor', 'Drag');
    $$('.cta-btn, .topbar-cta').forEach(function (a) { a.setAttribute('data-cursor', "Let's talk"); magnets.push({ el: a, x: 0, y: 0 }); });

    /* tilt + glare: ONE hover for every card-like piece of real work (opt in with data-tilt; the list below
       covers the existing pieces so the section builders need not edit anything). Up to 8deg, one eased
       return (lerp .12 per frame), one soft glare that follows the pointer. The tilt uses the `rotate`
       property, so it composes with any `transform` the scenes animate; if the piece already animates or
       sets `rotate` itself, the tilt goes on its first child or an injected inner wrapper instead. */
    var TILT_SEL = '[data-tilt], .fan-card, .cover, .rail-card, .run-card,' +
      ' .sa-post, .sa-logo .sa-tile, .sa-piece--type .sa-tile, .sa-otag, .sa-voice, .sa-s3-box .media, .sa-c2 .media,' +
      ' .sb-sheet, .sb-kebab__fig .media, .sb-sq';
    var tiltEls = $$(TILT_SEL).filter(function (el, i, all) {
      for (var p = el.parentElement; p; p = p.parentElement) if (all.indexOf(p) > -1) return false; // outermost only
      return true;
    });
    var tiltTarget = function (el) {
      var cs = getComputedStyle(el);
      var busy = el.style.rotate || (cs.rotate && cs.rotate !== 'none') || (cs.animationName && cs.animationName !== 'none');
      if (!busy) return el;
      var c = el.children.length === 1 ? el.firstElementChild : null;
      if (c && c.tagName !== 'IMG' && c.tagName !== 'svg' && getComputedStyle(c).rotate === 'none') return c;
      var w = doc.createElement('span'); w.className = 'fx-tilt-in';
      while (el.firstChild) w.appendChild(el.firstChild);
      el.appendChild(w); return w;
    };
    tiltEls.forEach(function (el) {
      var tg = tiltTarget(el), par = tg.parentElement;
      tg.classList.add('fx-tilt');
      if (getComputedStyle(tg).position === 'static') tg.classList.add('fx-tilt--rel');
      if (par) par.classList.add('fx-tilt-p');
      var g = doc.createElement('span'); g.className = 'fx-glare'; g.setAttribute('aria-hidden', 'true'); tg.appendChild(g);
      var t = { el: tg, g: g, x: 0, y: 0, a: 0, tx: 0, ty: 0, ta: 0 };
      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        if (par) { // keep the vanishing point on this piece, whatever else shares the parent
          var pr = par.getBoundingClientRect(), r = tg.getBoundingClientRect();
          par.style.perspectiveOrigin = (r.left - pr.left + r.width / 2).toFixed(0) + 'px ' + (r.top - pr.top + r.height / 2).toFixed(0) + 'px';
        }
      });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        var r = el.getBoundingClientRect();
        t.tx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
        t.ty = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
        t.ta = 1; kick();
      });
      el.addEventListener('pointerleave', function () { t.tx = 0; t.ty = 0; t.ta = 0; kick(); });
      tilts.push(t);
    });
    window.PI_FX.tilts = tilts;

    if (fan) {
      var drag = null;
      fan.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || !fan.classList.contains('in')) return;
        drag = { x0: e.clientX, s0: parseFloat(fan.style.getPropertyValue('--spread')) || 1 };
        fan.setPointerCapture(e.pointerId); fan.classList.add('is-drag');
      });
      fan.addEventListener('pointermove', function (e) {
        if (!drag) return;
        fan.style.setProperty('--spread', clamp(drag.s0 + (e.clientX - drag.x0) / 420, 0.3, 1.5).toFixed(3));
      });
      var endDrag = function () { if (!drag) return; drag = null; fan.classList.remove('is-drag'); fan.style.setProperty('--spread', '1'); };
      fan.addEventListener('pointerup', endDrag);
      fan.addEventListener('pointercancel', endDrag);
    }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      P.x = e.clientX; P.y = e.clientY; P.in = true;
      var lab = e.target && e.target.closest && e.target.closest('[data-cursor]');
      P.label = lab ? lab.getAttribute('data-cursor') : '';
      if (!started) { started = true; cx = P.x; cy = P.y; }
      kick();
    }, { passive: true });
    doc.addEventListener('mouseleave', function () { P.in = false; kick(); });
  }

  /* ---------- the frame ---------- */
  var lastY = window.pageYOffset, sm = 0, velSet = 0, shownLabel = null;
  window.PI.onFrame(function (st) {
    var y = st.y, vh = st.vh, more = false;

    // smoothed scroll velocity, exposed for devices
    var raw = y - lastY; lastY = y;
    sm += (raw - sm) * 0.14;
    if (Math.abs(sm) < 0.02) sm = 0; else more = true;
    var vel = clamp(sm / 45, -1, 1);
    window.PI_FX.vel = vel;
    if (Math.abs(vel - velSet) > 0.01 || (vel === 0 && velSet !== 0)) { velSet = vel; root.style.setProperty('--vel', vel.toFixed(3)); }

    // fills
    if (insight) {
      if (!insWords.length || !insWords[0].isConnected) insWords = Array.prototype.slice.call(insight.querySelectorAll('.w'));
      if (insWords.length) {
        var ir = insight.getBoundingClientRect();
        if (ir.bottom > -50 && ir.top < vh + 50) fillWords(insWords, clamp((vh * 0.86 - ir.top) / (vh * 0.42 + ir.height * 0.3), 0, 1), 0.18);
      }
    }
    for (var k = 0; k < chLines.length; k++) {
      var L = chLines[k], lr = L.li.getBoundingClientRect();
      if (lr.bottom < -50 || lr.top > vh + 50) continue;
      var lp = clamp((vh * 0.84 - lr.top) / (vh * 0.3), 0, 1);
      fillWords(L.spans, lp, 0.22);
      if (lp >= 1 && !L.ticked) L.ticked = st.t || 1;
    }
    for (var n = 0; n < chLines.length; n++) {
      var N = chLines[n];
      if (!N.ticked || !N.num || N.num.__fin) continue;
      if ((st.t || 0) - N.ticked >= 360) { N.num.textContent = N.final; N.num.__fin = 1; }
      else { N.num.textContent = '0' + Math.floor(Math.random() * 10); more = true; }
    }

    // pointer layer
    if (ptr && cursor) {
      if (P.in) {
        cx = lerp(cx, P.x, 0.35); cy = lerp(cy, P.y, 0.35);
        cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
        if (Math.abs(cx - P.x) > 0.3 || Math.abs(cy - P.y) > 0.3) more = true;
      }
      cursor.classList.toggle('is-hidden', !P.in);
      if (P.label !== shownLabel) { shownLabel = P.label; if (P.label) cLabel.textContent = P.label; cursor.classList.toggle('is-on', !!P.label); }
      for (var ti = 0; ti < tilts.length; ti++) {
        var T = tilts[ti];
        if (!T.ta && !T.a && !T.tx && !T.ty && !T.x && !T.y) continue;
        T.x = lerp(T.x, T.tx, 0.12); T.y = lerp(T.y, T.ty, 0.12); T.a = lerp(T.a, T.ta, 0.12);
        if (Math.abs(T.x - T.tx) < 0.002 && Math.abs(T.y - T.ty) < 0.002 && Math.abs(T.a - T.ta) < 0.005) { T.x = T.tx; T.y = T.ty; T.a = T.ta; }
        else more = true;
        var mag = Math.min(1, Math.sqrt(T.x * T.x + T.y * T.y));
        T.el.style.rotate = mag < 0.002 ? '' : (-T.y).toFixed(3) + ' ' + T.x.toFixed(3) + ' 0 ' + (mag * 8).toFixed(2) + 'deg';
        T.g.style.opacity = T.a.toFixed(3);
        T.g.style.setProperty('--gx', (T.x * 50 + 50).toFixed(1) + '%');
        T.g.style.setProperty('--gy', (T.y * 50 + 50).toFixed(1) + '%');
      }
      for (var mi = 0; mi < magnets.length; mi++) {
        var M = magnets[mi], mr = M.el.getBoundingClientRect();
        var mx = mr.left + mr.width / 2 - M.x, my = mr.top + mr.height / 2 - M.y;
        var dx = P.x - mx, dy = P.y - my, R = Math.max(mr.width, mr.height) * 0.75 + 40;
        var near = P.in && Math.sqrt(dx * dx + dy * dy) < R;
        var tx = near ? dx * 0.25 : 0, ty = near ? dy * 0.25 : 0;
        M.x = lerp(M.x, tx, 0.18); M.y = lerp(M.y, ty, 0.18);
        if (Math.abs(M.x - tx) > 0.1 || Math.abs(M.y - ty) > 0.1) more = true; else { M.x = tx; M.y = ty; }
        M.el.style.translate = (M.x || M.y) ? M.x.toFixed(1) + 'px ' + M.y.toFixed(1) + 'px' : '';
      }
    }
    return more;
  });
})();
