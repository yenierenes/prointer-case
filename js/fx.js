/* Pro-Inter case page — effects layer.
   Runs only under html.anim (JS on, no ?shot=1, no reduced motion). All per-frame work is done in
   page.js's single rAF loop via PI.onFrame(). Only transform / opacity / clip-path / filter / mask change.
   Exposes the smoothed scroll velocity as window.PI_FX.vel and as --vel on <html> (-1..1). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  window.PI_FX = { vel: 0 };
  if (!root.classList.contains('anim') || !window.PI || !window.PI.onFrame) return;
  root.classList.add('fx');

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  var kick = window.PI.kick;
  var mqPtr = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  var desktop = function () { return window.innerWidth > 860; };
  var ptr = mqPtr.matches && desktop();
  if (ptr) root.classList.add('fx-ptr');

  /* =========================================================
     2. LED resolve on work images
     ========================================================= */
  var ledImgs = $$('.media img, .fan-card img, .cover img').filter(function (im) { return !im.closest('.hero, [data-pi]'); });
  ledImgs.forEach(function (im) {
    var box = im.closest('[data-rv]');
    if (!box) return;
    var unit = im.closest('.fan-card, .cover, .rail-card, .run-card') || box;
    var gi = Array.prototype.indexOf.call(unit.parentElement.children, unit);
    im.classList.add('fx-led', 'fx-wait');
    im.style.setProperty('--gd', Math.min(gi, 4) * 130 + 'ms');
    function go() {
      if (im.__go) return; im.__go = 1;
      requestAnimationFrame(function () { requestAnimationFrame(function () { im.classList.remove('fx-wait'); }); });
      setTimeout(function () { im.classList.add('fx-done'); }, Math.min(gi, 4) * 130 + 1500);
    }
    if (box.classList.contains('in')) go();
    else new MutationObserver(function (m, obs) { if (box.classList.contains('in')) { obs.disconnect(); go(); } })
      .observe(box, { attributes: true, attributeFilter: ['class'] });
  });

  /* =========================================================
     3. depth: inner parallax frames, hero, velocity
     ========================================================= */
  var depth = $$('.media--bleed, .rail-card, .run-card').filter(function (f) { return f.querySelector('img'); });
  depth.forEach(function (f) { f.setAttribute('data-depth', ''); });
  var hero = doc.querySelector('.hero'), heroMedia = doc.querySelector('.hero-media'), heroInner = doc.querySelector('.hero-inner');
  var fan = doc.querySelector('.fan'), runRow = doc.querySelector('.run-row');
  var lastY = window.pageYOffset, sm = 0, velSet = 0, skewSet = 0;

  /* =========================================================
     4. fills: insight + challenge lines
     ========================================================= */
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

  /* =========================================================
     curved band: section entrances
     ========================================================= */
  var bandN = 0;
  $$('.challenge, .role, .svc--pack, .impact').forEach(function (sec) {
    var id = 'fxbg' + (bandN++);
    var b = doc.createElement('span');
    b.className = 'fx-band'; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<svg viewBox="0 0 1440 110" preserveAspectRatio="none" focusable="false"><defs><linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="0">' +
      '<stop offset="0" stop-color="#005D3C"/><stop offset=".55" stop-color="#00B538"/><stop offset="1" stop-color="#5DAA57"/></linearGradient></defs>' +
      '<path d="M0 70 C 380 6, 920 0, 1440 34 L1440 70 C 920 38, 400 44, 0 108 Z" fill="url(#' + id + ')"/></svg>';
    sec.classList.add('fx-has-band');
    sec.insertBefore(b, sec.firstChild);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { b.classList.add('go'); io.disconnect(); } });
    }, { rootMargin: '0px 0px -30% 0px' });
    io.observe(sec);
  });

  /* =========================================================
     6. background cross-fade + sign-off marquee
     ========================================================= */
  var fxbg = doc.createElement('div'); fxbg.className = 'fx-bg'; fxbg.setAttribute('aria-hidden', 'true');
  doc.body.insertBefore(fxbg, doc.body.firstChild);
  root.classList.add('fx-xfade');
  var COL = { dark: [18, 18, 18], green: [0, 93, 60], paper: [238, 238, 238] };
  var segs = Array.prototype.slice.call(doc.querySelector('main').children).map(function (el) {
    return { el: el, c: el.classList.contains('challenge') ? COL.green : el.classList.contains('paper') ? COL.paper : COL.dark };
  });
  var bgSet = '';
  function bgFrame(vh) {
    var c = vh * 0.62, zone = vh * 0.14, col = COL.dark;
    for (var i = 0; i < segs.length; i++) {
      var r = segs[i].el.getBoundingClientRect();
      if (r.top <= c && r.bottom > c) {
        col = segs[i].c;
        var prev = segs[i - 1], next = segs[i + 1];
        if (prev && prev.c !== col && c - r.top < zone) {
          var t = (c - r.top + zone) / (2 * zone); col = mix(prev.c, col, smooth(smooth(t)));
        } else if (next && next.c !== col && r.bottom - c < zone) {
          var t2 = (c - r.bottom + zone) / (2 * zone); col = mix(col, next.c, smooth(smooth(t2)));
        }
        break;
      }
    }
    var css = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
    if (css !== bgSet) { bgSet = css; fxbg.style.backgroundColor = css; }
  }
  function mix(a, b, t) { return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]; }

  var signoff = doc.querySelector('.signoff'), mq = null, mqSpan = null, mqX = 0, mqDir = 1, mqW = 0;
  if (signoff) {
    mq = doc.createElement('div'); mq.className = 'fx-marquee'; mq.setAttribute('aria-hidden', 'true');
    var phrase = 'du bon, au bon prix';
    mq.innerHTML = '<span>' + phrase + '</span><span>' + phrase + '</span><span>' + phrase + '</span><span>' + phrase + '</span>';
    signoff.insertBefore(mq, signoff.firstChild);
    mqSpan = mq.firstChild;
  }

  /* =========================================================
     7. #prointercase: letters arrive with an LED flicker
     ========================================================= */
  var tag = doc.querySelector('.hashtag[data-fx="flicker"]');
  if (tag) {
    var ci = 0;
    Array.prototype.slice.call(tag.childNodes).forEach(function (n) {
      var holder = n.nodeType === 1 ? n : null, text = n.textContent;
      var frag = doc.createDocumentFragment();
      text.split('').forEach(function (ch) {
        var s = doc.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--ci', ci++); frag.appendChild(s);
      });
      if (holder) { holder.textContent = ''; holder.appendChild(frag); } else { tag.replaceChild(frag, n); }
    });
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { tag.classList.add('fx-on'); tio.disconnect(); } });
    }, { rootMargin: '0px 0px -15% 0px', threshold: 0.4 });
    tio.observe(tag);
  }

  /* =========================================================
     5. pointer: cursor, tilt + glare, magnet, spotlight, fan drag, lightbox
     ========================================================= */
  var P = { x: -999, y: -999, in: false, label: '', spot: false };
  var cursor, cDisc, cLabel, cx = -999, cy = -999, spot, sx = -999, sy = -999, tilts = [], magnets = [], lb, lbImg, lbClose, lastFocus;
  if (ptr) {
    cursor = doc.createElement('div'); cursor.className = 'fx-cursor is-hidden'; cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<div class="fx-cursor__disc"><span class="fx-cursor__label"></span></div>';
    doc.body.appendChild(cursor); cDisc = cursor.firstChild; cLabel = cDisc.firstChild;
    spot = doc.createElement('div'); spot.className = 'fx-spot'; spot.setAttribute('aria-hidden', 'true');
    doc.body.insertBefore(spot, fxbg.nextSibling);

    // lightbox for "View"
    lb = doc.createElement('div'); lb.className = 'fx-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image view');
    lb.innerHTML = '<img alt=""><button type="button">Close</button>';
    doc.body.appendChild(lb); lbImg = lb.firstChild; lbClose = lb.lastChild;
    function closeLb() { if (!lb.classList.contains('is-open')) return; lb.classList.remove('is-open'); if (lastFocus) lastFocus.focus && lastFocus.focus({ preventScroll: true }); }
    function openLb(img) {
      lastFocus = doc.activeElement;
      lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
      lb.classList.add('is-open'); lbClose.focus({ preventScroll: true });
    }
    lb.addEventListener('click', closeLb);
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });
    window.addEventListener('wheel', closeLb, { passive: true });

    // labels
    ledImgs.forEach(function (im) {
      var box = im.closest('.cover, .media');
      if (!box || box.closest('.fan')) return;
      box.setAttribute('data-cursor', 'View'); box.classList.add('fx-view');
      box.addEventListener('click', function () { openLb(im); });
    });
    if (fan) fan.setAttribute('data-cursor', 'Drag');
    $$('.cta-btn, .topbar-cta').forEach(function (a) { a.setAttribute('data-cursor', "Let's talk"); magnets.push({ el: a, x: 0, y: 0 }); });

    // tilt + glare
    $$('.fan-card, .cover, .rail-card, .run-card').forEach(function (el) {
      var g = doc.createElement('span'); g.className = 'fx-glare'; g.setAttribute('aria-hidden', 'true'); el.appendChild(g);
      var t = { el: el, g: g, x: 0, y: 0, a: 0, tx: 0, ty: 0, ta: 0 };
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        t.tx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
        t.ty = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
        t.ta = 1; kick();
      });
      el.addEventListener('pointerleave', function () { t.tx = 0; t.ty = 0; t.ta = 0; kick(); });
      tilts.push(t);
    });

    // fan drag: spread or gather
    if (fan) {
      var drag = null;
      fan.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || !fan.classList.contains('in')) return;
        drag = { x0: e.clientX, s0: parseFloat(fan.style.getPropertyValue('--spread')) || 1, moved: false, id: e.pointerId, card: e.target.closest('.fan-card') };
        fan.setPointerCapture(e.pointerId); fan.classList.add('is-drag');
      });
      fan.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x0;
        if (Math.abs(dx) > 6) drag.moved = true;
        fan.style.setProperty('--spread', clamp(drag.s0 + dx / 420, 0.3, 1.5).toFixed(3));
      });
      function endDrag() {
        if (!drag) return;
        var d = drag; drag = null;
        fan.classList.remove('is-drag');
        fan.style.setProperty('--spread', '1');
        if (!d.moved && d.card) { var im = d.card.querySelector('img'); if (im) openLb(im); }
      }
      fan.addEventListener('pointerup', endDrag);
      fan.addEventListener('pointercancel', endDrag);
    }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      P.x = e.clientX; P.y = e.clientY; P.in = true;
      var t = e.target && e.target.closest ? e.target : null;
      var lab = t && t.closest('[data-cursor]');
      P.label = lab && !lb.classList.contains('is-open') ? lab.getAttribute('data-cursor') : '';
      P.spot = !!(t && t.closest('main') && !t.closest('.paper, [data-pi="journey"]'));
      if (cx < -900) { cx = P.x; cy = P.y; sx = P.x; sy = P.y; }
      kick();
    }, { passive: true });
    doc.addEventListener('mouseleave', function () { P.in = false; kick(); });
  }

  /* =========================================================
     the frame
     ========================================================= */
  var shownLabel = null;
  window.PI.onFrame(function (st) {
    var y = st.y, vh = st.vh, more = false, wide = st.vw > 860;

    // velocity (smoothed, px/frame -> -1..1)
    var raw = y - lastY; lastY = y;
    sm += (raw - sm) * 0.14;
    if (Math.abs(sm) < 0.02) sm = 0; else more = true;
    var vel = clamp(sm / 45, -1, 1);
    window.PI_FX.vel = vel;
    if (Math.abs(vel - velSet) > 0.01 || (vel === 0 && velSet !== 0)) { velSet = vel; root.style.setProperty('--vel', vel.toFixed(3)); }

    // skew on the fan and the run
    var sk = wide ? Math.round(vel * 2.4 * 100) / 100 : 0;
    if (sk !== skewSet) {
      skewSet = sk;
      var tr = sk ? 'skewY(' + sk + 'deg)' : '';
      if (fan) fan.style.transform = tr;
      if (runRow) runRow.style.transform = tr;
    }

    // hero parallax + gentle scale-out
    if (heroMedia && heroInner) {
      var hb = heroMedia.getBoundingClientRect();
      if (hb.bottom > -50) {
        var hp = clamp(-hb.top / hb.height, 0, 1);
        heroInner.style.translate = '0 ' + (hp * 5).toFixed(2) + '%';
        heroMedia.style.scale = (1 - hp * 0.06).toFixed(4);
      }
    }

    // inner parallax
    for (var d = 0; d < depth.length; d++) {
      var f = depth[d], r = f.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      var c = clamp(((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
      var im = f.__img || (f.__img = f.querySelector('img'));
      im.style.translate = '0 ' + (-c * 5).toFixed(2) + '%';
    }

    // fills
    if (insight) {
      if (!insWords.length || !insWords[0].isConnected) insWords = Array.prototype.slice.call(insight.querySelectorAll('.w'));
      if (insWords.length) {
        var ir = insight.getBoundingClientRect();
        if (ir.bottom > -50 && ir.top < vh + 50) fillWords(insWords, clamp((vh * 0.86 - ir.top) / (vh * 0.42 + ir.height * 0.3), 0, 1), 0.16);
      }
    }
    for (var k = 0; k < chLines.length; k++) {
      var L = chLines[k], lr = L.li.getBoundingClientRect();
      if (lr.bottom < -50 || lr.top > vh + 50) continue;
      var lp = clamp((vh * 0.84 - lr.top) / (vh * 0.3), 0, 1);
      fillWords(L.spans, lp, 0.2);
      if (lp >= 1 && !L.ticked) L.ticked = st.t || 1;
    }
    for (var n = 0; n < chLines.length; n++) {
      var N = chLines[n];
      if (!N.ticked || !N.num || N.num.__fin) continue;
      var el = (st.t || 0) - N.ticked;
      if (el >= 380) { N.num.textContent = N.final; N.num.__fin = 1; }
      else { N.num.textContent = '0' + Math.floor(Math.random() * 10); more = true; }
    }

    // background cross-fade
    bgFrame(vh);

    // marquee behind the sign-off
    if (mq) {
      var sr = signoff.getBoundingClientRect();
      if (sr.bottom > 0 && sr.top < vh) {
        if (!mqW) mqW = mqSpan.offsetWidth;
        if (vel > 0.02) mqDir = 1; else if (vel < -0.02) mqDir = -1;
        mqX -= (0.6 + Math.abs(vel) * 16) * mqDir;
        if (mqX <= -mqW) mqX += mqW; else if (mqX > 0) mqX -= mqW;
        mq.style.transform = 'translate3d(' + mqX.toFixed(1) + 'px,-50%,0)';
        more = true;
      }
    }

    // pointer layer
    if (ptr && cursor) {
      if (P.in) {
        cx = lerp(cx, P.x, 0.32); cy = lerp(cy, P.y, 0.32);
        cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
        if (Math.abs(cx - P.x) > 0.3 || Math.abs(cy - P.y) > 0.3) more = true;
        sx = lerp(sx, P.x, 0.12); sy = lerp(sy, P.y, 0.12);
        spot.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
        if (Math.abs(sx - P.x) > 0.5 || Math.abs(sy - P.y) > 0.5) more = true;
      }
      cursor.classList.toggle('is-hidden', !P.in);
      spot.classList.toggle('is-on', P.in && P.spot);
      if (P.label !== shownLabel) {
        shownLabel = P.label;
        if (P.label) cLabel.textContent = P.label;
        cursor.classList.toggle('is-on', !!P.label);
      }
      for (var ti = 0; ti < tilts.length; ti++) {
        var T = tilts[ti];
        if (!T.ta && !T.a && !T.x && !T.y) continue;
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
        var dx = P.x - mx, dy = P.y - my, R = Math.max(mr.width, mr.height) * 0.75 + 48;
        var near = P.in && Math.sqrt(dx * dx + dy * dy) < R;
        var tx = near ? dx * 0.3 : 0, ty = near ? dy * 0.3 : 0;
        M.x = lerp(M.x, tx, 0.18); M.y = lerp(M.y, ty, 0.18);
        if (Math.abs(M.x - tx) > 0.1 || Math.abs(M.y - ty) > 0.1) more = true; else { M.x = tx; M.y = ty; }
        M.el.style.translate = (M.x || M.y) ? M.x.toFixed(1) + 'px ' + M.y.toFixed(1) + 'px' : '';
      }
    }
    return more;
  });
})();
