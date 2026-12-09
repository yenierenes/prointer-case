/* Pro-Inter case · device "urne"
   The floor-standing contest entry box folds itself, in code, from its real print file
   ("Urne sol - 470x300x940", 200 dpi) while the reader scrolls through a tall wrapper:
     print file (flat, face up) → die-cut (off-cuts fall away) → the body wrap lifts, the back panel
     and glue flap fold, both sides fold, the tube settles on its back → the box stands up →
     the lid flies in and folds down onto the slanted top → the header strip stands up, folds double
     and drops in behind the box → the two ballot trays (separate yellow parts, not in the print file)
     drop in → assembled (75 %) → a slow turn showing front and side.
   Panels, measured on the print file (sheet mm, 200 dpi):
     body wrap y 691.9–1847.6 · glue 174.75–210.1 · back 210.1–680.1 · left side 680.1–980.1 ·
     front 980.1–1450.1 (top cut at 940 mm) · right side 1450.1–1750.1 · beyond 1750.1 = off-cut.
     header strip 194.6–1675.4 × 67.6–632.5 (fold at 935.0) · lid 1860.8–2391.7 × 567.4–937.3.
   Mount (the page owns it):
     <div data-pi="urne"><img src="img/pi_urne_assembled.webp" alt="…" width="1200" height="1500"></div>
   The still is the no-JS / no-WebGL state and is a frame of this device's own render.
   three.js (core only) loads lazily from js/vendor/three.urne.min.js when the mount nears the viewport.
   URL switches: ?shot=1 static assembled view · ?p=0..1 freeze the fold · ?still=1 export framing. */
(function () {
  'use strict';

  var SRC = (document.currentScript && document.currentScript.src) || '';
  function url(p) { try { return new URL(p, SRC || location.href).href; } catch (e) { return p; } }
  var QS = ''; try { QS = location.search || ''; } catch (e) {}
  function qp(n) { var m = new RegExp('[?&]' + n + '=([^&#]*)').exec(QS); return m ? decodeURIComponent(m[1]) : null; }
  function mq(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }
  var FP = qp('p'), FORCE_P = FP !== null && !isNaN(parseFloat(FP)) ? Math.max(0, Math.min(1, parseFloat(FP))) : null;
  var EXPORT = qp('still') === '1';

  /* ---------- box geometry (metres) ---------- */
  var D2R = Math.PI / 180;
  var T = 0.003;                       // board thickness
  var W = 0.47, DP = 0.30;             // width, depth
  var HF = 0.94, HB = 1.1557;          // front height (the 940 of the file name), back height (full art height)
  var RISE = HB - HF;                  // 215.7 mm → slant √(300² + 215.7²) = 369.5 mm = the lid piece
  var GAMMA_C = -(90 - Math.atan2(RISE, DP) / D2R) * D2R;
  var LW = 0.5309, LH = 0.3699;        // lid piece
  var HW = 0.5649, HH = 0.7404;        // header board, each half
  var GL = 0.03835;                    // glue flap + crease
  // sheet millimetres → world (flat): the front panel's bottom-centre sits on the stand-up hinge line
  var SX = 1215.1, SY = 1847.6;
  function wx(sx) { return (sx - SX) / 1000; }
  function wz(sy) { return (sy - SY) / 1000 - DP / 2; }
  // texture rects on the sheet [x0, y0, x1, y1] (mm) and atlas u-ranges
  var R_FRONT = [980.1, 907.6, 1450.1, 1847.6], R_BACK = [174.75, 691.9, 680.1, 1847.6],
      R_B = [680.1, 691.9, 980.1, 1847.6], R_D = [1450.1, 691.9, 1750.1, 1847.6],
      U_B = [0, 532 / 1080], U_D = [548 / 1080, 1];

  /* ---------- the fold, as progress ranges ---------- */
  var TL = {
    cut: [.055, .125], lift: [.08, .18], foldA: [.15, .26], foldG: [.17, .26], foldS: [.19, .33],
    lower: [.325, .395], stand: [.385, .52],
    hTurn: [.43, .50], hStand: [.47, .56], lidFly: [.50, .60], hFold: [.55, .625], lidClose: [.585, .665],
    hPlace: [.615, .705], trayL: [.665, .715], trayR: [.69, .74]
  };
  var DONE = 0.75, STATIC_P = 0.82;
  // camera keys: target, azimuth/elevation (deg), half-extents to keep in frame (m)
  var KEYS = [
    { p: 0,    t: [-0.005, 0, -1.03], az: 0,   el: 64, fw: 1.33, fh: 1.0 },
    { p: 0.06, t: [-0.005, 0, -1.03], az: -2,  el: 62, fw: 1.33, fh: 1.0 },
    { p: 0.21, t: [0.05, 0.24, -1.0],  az: -22, el: 54, fw: 1.0,  fh: 0.9 },
    { p: 0.36, t: [0.05, 0.18, -0.92], az: -30, el: 45, fw: 0.9,  fh: 0.8 },
    { p: 0.50, t: [-0.17, 0.72, -0.25], az: -26, el: 19, fw: 1.08, fh: 1.02 },
    { p: 0.63, t: [-0.10, 0.95, -0.15], az: -26, el: 14, fw: 0.98, fh: 1.12 },
    { p: 0.75, t: [0, 0.93, 0],       az: -28, el: 9,  fw: 0.50, fh: 1.0 },
    { p: 1,    t: [0, 0.93, 0],       az: -62, el: 11, fw: 0.50, fh: 1.0 }
  ];

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function rmp(p, r) { return c01((p - r[0]) / (r[1] - r[0])); }
  function eio(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function eout(x) { return 1 - Math.pow(1 - x, 3); }
  function lerp(a, b, s) { return a + (b - a) * s; }
  function bez(a, b, c, d, t, o) {
    var u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
    for (var i = 0; i < 3; i++) o[i] = k0 * a[i] + k1 * b[i] + k2 * c[i] + k3 * d[i];
    return o;
  }
  // monotone cubic through (xs, ys): smooth camera without overshoot
  function mono(xs, ys) {
    var n = xs.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var q = 3 / Math.sqrt(s); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
    }
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      var k = 0; while (x > xs[k + 1]) k++;
      var h = xs[k + 1] - xs[k], t = (x - xs[k]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1];
    };
  }

  /* ---------- shared loaders ---------- */
  var threeP = null, texP = null;
  function loadThree() {
    if (window.PIURNE3) return Promise.resolve(window.PIURNE3);
    if (threeP) return threeP;
    threeP = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = url('vendor/three.urne.min.js'); s.async = true;
      s.onload = function () { if (window.PIURNE3) res(window.PIURNE3); else rej(new Error('three')); };
      s.onerror = function () { rej(new Error('three')); };
      document.head.appendChild(s);
    });
    return threeP;
  }
  var TEX = ['front', 'back', 'sides', 'lid', 'header_front', 'header_back', 'sheet'];
  function loadImg(name) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { res(im); }, function () { res(im); }); };
      im.onerror = function () { rej(new Error('img ' + name)); };
      im.src = url('../img/pi_urne_' + name + '.webp');
    }).then(function (im) {
      // WebGL refuses tainted images (file://, or an opaque-origin sandbox without CORS): find out now
      var c = document.createElement('canvas'); c.width = c.height = 1;
      var x = c.getContext('2d'); x.drawImage(im, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1);
      return im;
    });
  }
  function loadTextures() {
    if (!texP) texP = Promise.all(TEX.map(loadImg)).then(function (a) { var o = {}; TEX.forEach(function (n, i) { o[n] = a[i]; }); return o; });
    return texP;
  }
  function hasWebGL() {
    // file:// pages cannot hand images to WebGL (unique origin, no CORS): show the still, quietly
    try { if (location.protocol === 'file:') return false; } catch (e) {}
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch (e) { return false; }
  }

  /* ---------- geometry: a board slab from a convex polygon ----------
     print face at z = 0 (+z), inside face at z = -t; each edge is either a crease ('p': the print wraps
     round it, so the edge takes the print colour) or a cut ('b': white-grey board). Groups: print, board, inside. */
  function slab(P, poly, uvOf, kinds, t) {
    t = t || T;
    var G = { p: [[], [], []], b: [[], [], []], i: [[], [], []] };
    function put(g, v, n, uv) { var a = G[g]; a[0].push(v[0], v[1], v[2]); a[1].push(n[0], n[1], n[2]); a[2].push(uv[0], uv[1]); }
    var n = poly.length, uvs = poly.map(function (q) { return uvOf(q[0], q[1]); }), i, Z = [0, 0];
    for (i = 1; i < n - 1; i++) {
      put('p', [poly[0][0], poly[0][1], 0], [0, 0, 1], uvs[0]);
      put('p', [poly[i][0], poly[i][1], 0], [0, 0, 1], uvs[i]);
      put('p', [poly[i + 1][0], poly[i + 1][1], 0], [0, 0, 1], uvs[i + 1]);
      put('i', [poly[0][0], poly[0][1], -t], [0, 0, -1], Z);
      put('i', [poly[i + 1][0], poly[i + 1][1], -t], [0, 0, -1], Z);
      put('i', [poly[i][0], poly[i][1], -t], [0, 0, -1], Z);
    }
    for (i = 0; i < n; i++) {
      var a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy);
      var nn = [dy / L, -dx / L, 0], k = kinds.charAt(i) === 'p' ? 'p' : 'b';
      var ua = k === 'p' ? uvs[i] : Z, ub = k === 'p' ? uvs[(i + 1) % n] : Z;
      var A = [a[0], a[1], 0], B = [b[0], b[1], 0], C = [b[0], b[1], -t], D = [a[0], a[1], -t];
      put(k, A, nn, ua); put(k, C, nn, ub); put(k, B, nn, ub);
      put(k, A, nn, ua); put(k, D, nn, ua); put(k, C, nn, ub);
    }
    var geo = new P.BufferGeometry(), pos = [], nor = [], uv = [], start = 0;
    ['p', 'b', 'i'].forEach(function (k, mi) {
      var g = G[k], cnt = g[0].length / 3;
      if (!cnt) return;
      Array.prototype.push.apply(pos, g[0]); Array.prototype.push.apply(nor, g[1]); Array.prototype.push.apply(uv, g[2]);
      geo.addGroup(start, cnt, mi); start += cnt;
    });
    geo.setAttribute('position', new P.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new P.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new P.Float32BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    return geo;
  }
  function flatPoly(P, poly) { // single-sided flat polygon (the ballot slot)
    var pos = [], nor = [];
    for (var i = 1; i < poly.length - 1; i++) {
      [poly[0], poly[i], poly[i + 1]].forEach(function (q) { pos.push(q[0], q[1], 0); nor.push(0, 0, 1); });
    }
    var g = new P.BufferGeometry();
    g.setAttribute('position', new P.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new P.Float32BufferAttribute(nor, 3));
    return g;
  }
  function capsule(w, h, seg) {
    var r = h / 2, out = [], i, a;
    for (i = 0; i <= seg; i++) { a = -Math.PI / 2 + Math.PI * i / seg; out.push([w / 2 - r + r * Math.cos(a), r * Math.sin(a)]); }
    for (i = 0; i <= seg; i++) { a = Math.PI / 2 + Math.PI * i / seg; out.push([-w / 2 + r + r * Math.cos(a), r * Math.sin(a)]); }
    return out;
  }
  // uv for a wrap panel whose local frame starts at sheet x = ox (local y up = sheet y down from SY)
  function uvWrap(ox, r, u) {
    u = u || [0, 1];
    return function (x, y) {
      var sx = ox + x * 1000, sy = SY - y * 1000;
      return [u[0] + (sx - r[0]) / (r[2] - r[0]) * (u[1] - u[0]), 1 - (sy - r[1]) / (r[3] - r[1])];
    };
  }

  /* ---------- one mount ---------- */
  function setup(el) {
    if (el.__piUrne) return;
    el.__piUrne = 1;
    var doc = document.documentElement;
    var shot = /[?&]shot=1\b/.test(QS) || doc.classList.contains('is-shot');
    var rm = mq('(prefers-reduced-motion: reduce)');
    var statik = shot || rm || EXPORT;
    var forced = FORCE_P !== null && !statik;
    var phone = mq('(max-width: 860px)');
    var canDrag = !shot && !EXPORT && !phone && mq('(hover: hover) and (pointer: fine)');

    function mk(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
    var still = el.querySelector('img');
    if (!still) {
      still = mk('img'); still.src = url('../img/pi_urne_assembled.webp');
      still.alt = 'Pro-Inter contest entry box, assembled'; still.width = 1200; still.height = 1500;
    }
    still.classList.add('pi-urne__still');
    var stage = mk('div', 'pi-urne__stage'), gl = mk('div', 'pi-urne__gl'), steps = mk('ol', 'pi-urne__steps'),
        hint = mk('p', 'pi-urne__hint'), cap = mk('p', 'pi-urne__cap');
    gl.setAttribute('aria-hidden', 'true'); steps.setAttribute('aria-hidden', 'true'); hint.setAttribute('aria-hidden', 'true');
    var stepEls = ['Print file', 'Folding', 'Assembled'].map(function (s) { var li = mk('li'); li.textContent = s; steps.appendChild(li); return li; });
    hint.textContent = 'Drag to turn';
    cap.appendChild(document.createTextNode('Entry box folded in code from the print file · '));
    var dim = mk('span', 'pi-urne__dim'); dim.textContent = '470 × 300 × 940 mm'; cap.appendChild(dim);
    stage.appendChild(still); stage.appendChild(gl); stage.appendChild(steps); stage.appendChild(hint); stage.appendChild(cap);
    el.appendChild(stage);
    el.classList.add('pi-urne');
    if (statik) el.classList.add('pi-urne--static');
    if (forced) el.classList.add('pi-urne--forced');
    if (EXPORT) el.classList.add('pi-urne--export');
    if (canDrag) el.classList.add('pi-urne--can-drag');

    var stepOn = -1, doneOn = null;
    function setStep(p) {
      var i = p < TL.cut[0] ? 0 : p < DONE - 0.005 ? 1 : 2;
      if (i !== stepOn) { stepEls.forEach(function (li, k) { li.classList.toggle('is-on', k === i); }); stepOn = i; }
      var d = p >= DONE - 0.005;
      if (d !== doneOn) { el.classList.toggle('pi-urne--done', d); doneOn = d; }
    }
    setStep(statik ? STATIC_P : FORCE_P !== null ? FORCE_P : 0);

    var dead = false;
    function fallback() {
      if (dead) return; dead = true;
      el.classList.remove('pi-urne--ready');
      el.classList.add('pi-urne--fallback');
      el.setAttribute('data-urne', 'fallback');
    }
    if (!hasWebGL()) { fallback(); return; }

    var started = false;
    function start() {
      if (started) return; started = true;
      loadThree().then(function (P) {
        return loadTextures().then(function (imgs) { build(P, imgs); });
      }).catch(function () { fallback(); });
    }
    if ('IntersectionObserver' in window && !statik) {
      var near = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { near.disconnect(); start(); }
      }, { rootMargin: '150% 0px 150% 0px' });
      near.observe(el);
    } else start();

    /* ---------- the scene ---------- */
    function build(P, imgs) {
      if (dead) return;
      var renderer;
      try {
        renderer = new P.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: EXPORT });
      } catch (e) { fallback(); return; }
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = P.SRGBColorSpace;
      renderer.toneMapping = P.NoToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = P.PCFShadowMap;
      var canvas = renderer.domElement;
      gl.appendChild(canvas);
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fallback(); });

      var aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      var texs = [];
      function tex(img) { var t = new P.Texture(img); t.colorSpace = P.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; texs.push(t); return t; }
      var mEdge = new P.MeshLambertMaterial({ color: 0xe6e3dc });
      var mIn = new P.MeshLambertMaterial({ color: 0x8a857c });
      function mPrint(img) { return new P.MeshLambertMaterial({ map: tex(img) }); } // matte print on board
      var mFront = mPrint(imgs.front), mBack = mPrint(imgs.back), mSides = mPrint(imgs.sides), mLid = mPrint(imgs.lid),
          mHF = mPrint(imgs.header_front), mHB = mPrint(imgs.header_back);
      var FIT = []; // corners the camera must keep in frame (every die-cut piece; not the trays, which drop in from above)
      function piece(poly, uvf, kinds, mat) {
        var m = new P.Mesh(slab(P, poly, uvf, kinds), [mat, mEdge, mIn]);
        m.castShadow = true; m.receiveShadow = true;
        FIT.push([m, poly]);
        return m;
      }
      function grp(parent, x, y, z) { var g = new P.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; }

      var scene = new P.Scene();
      var cam = new P.PerspectiveCamera(30, 1, 0.05, 40);

      // light: one key (front-left, high), a soft hemisphere, shadows onto an invisible floor
      scene.add(new P.HemisphereLight(0xffffff, 0x4c4b47, 2.0));
      var key = new P.DirectionalLight(0xffffff, 3.05);
      var kAz = -36 * D2R, kEl = 46 * D2R;
      key.target.position.set(0, 0.5, -0.8);
      key.position.set(7 * Math.cos(kEl) * Math.sin(kAz), 0.5 + 7 * Math.sin(kEl), -0.8 + 7 * Math.cos(kEl) * Math.cos(kAz));
      key.castShadow = true;
      var sc = key.shadow.camera; sc.left = -2.1; sc.right = 2.1; sc.top = 2.1; sc.bottom = -2.1; sc.near = 3; sc.far = 12;
      key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
      key.shadow.bias = -0.0005; key.shadow.normalBias = 0.01; key.shadow.radius = 3;
      scene.add(key); scene.add(key.target);

      var floor = new P.Mesh(new P.PlaneGeometry(9, 9), new P.ShadowMaterial({ opacity: 0.34 }));
      floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.8); floor.receiveShadow = true;
      scene.add(floor);

      // contact shadow: a soft blob under the box once it rests on the floor
      var bc = document.createElement('canvas'); bc.width = bc.height = 128;
      var bx = bc.getContext('2d'), gr = bx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      bx.fillStyle = gr; bx.fillRect(0, 0, 128, 128);
      var blobT = new P.CanvasTexture(bc);
      var blob = new P.Mesh(new P.PlaneGeometry(1, 1), new P.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity: 0 }));
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.0012; blob.renderOrder = 1;
      scene.add(blob);

      // the flat print file (black background keyed out): what is not a die-cut piece is the off-cut
      var mSheet = new P.MeshLambertMaterial({ map: tex(imgs.sheet), transparent: true, depthWrite: false });
      var sheet = new P.Mesh(new P.PlaneGeometry(2.42, 1.86), mSheet);
      sheet.rotation.x = -Math.PI / 2; sheet.position.set(wx(1210), 0.0006, wz(970));
      scene.add(sheet);
      FIT.push([sheet, [[-1.21, -0.93], [1.21, -0.93], [1.21, 0.93], [-1.21, 0.93]], mSheet]);

      // body wrap: front (root) → right side; → left side → back → glue flap
      var wrap = grp(scene);
      wrap.add(piece([[-W / 2 + T, 0], [W / 2 - T, 0], [W / 2 - T, HF], [-W / 2 + T, HF]], uvWrap(SX, R_FRONT), 'bpbp', mFront));
      var pivD = grp(wrap, W / 2, 0, 0);
      pivD.add(piece([[0, 0], [DP, 0], [DP, HB], [0, HF]], uvWrap(1450.1, R_D, U_D), 'bbbp', mSides));
      var pivB = grp(wrap, -W / 2, 0, 0), bx0 = -DP + T;
      pivB.add(piece([[bx0, 0], [0, 0], [0, HF], [bx0, HF + (-bx0 / DP) * RISE]], uvWrap(980.1, R_B, U_B), 'bpbp', mSides));
      var pivA = grp(pivB, -DP, 0, 0);
      pivA.add(piece([[-W + T, 0], [0, 0], [0, HB], [-W + T, HB]], uvWrap(680.1, R_BACK), 'bpbp', mBack));
      var pivG = grp(pivA, -W + T, 0, 0);
      pivG.add(piece([[-GL, 0.015], [-T, 0], [-T, HB], [-GL, HB - 0.015]], uvWrap(680.1 - (W - T) * 1000, R_BACK), 'bpbb', mBack));

      // header board: front half, back half hinged at the top fold
      var hdr = grp(scene);
      hdr.add(piece([[-HW / 2, 0], [HW / 2, 0], [HW / 2, HH], [-HW / 2, HH]], function (x, y) { return [x / HW + 0.5, y / HH]; }, 'bbpb', mHF));
      var hPiv = grp(hdr, 0, HH, -T);
      var hBack = piece([[-HW / 2, 0], [HW / 2, 0], [HW / 2, HH], [-HW / 2, HH]], function (x, y) { return [0.5 - x / HW, 1 - y / HH]; }, 'pbbb', mHB);
      hBack.position.z = T; hPiv.add(hBack);

      // lid: hinged on its back edge (inner face), so it can fold down onto the slanted top
      var lidH = grp(scene);
      var lid = piece([[-LW / 2, 0], [LW / 2, 0], [LW / 2, LH], [-LW / 2, LH]], function (x, y) { return [x / LW + 0.5, y / LH]; }, 'bbbb', mLid);
      lid.position.set(0, -LH, T); lidH.add(lid);
      // the ballot slot is a die-cut (not printed): a dark opening with the board's cut edge round it
      var mSlot = new P.MeshBasicMaterial({ color: 0x040705, transparent: true, opacity: 0, depthWrite: false });
      var mRim = new P.MeshLambertMaterial({ color: 0xd9d5cc, transparent: true, opacity: 0, depthWrite: false });
      var rim = new P.Mesh(flatPoly(P, capsule(0.132, 0.0175, 10)), mRim);
      rim.position.set(0, LH * 0.60, 0.0004); lid.add(rim);
      var slot = new P.Mesh(flatPoly(P, capsule(0.126, 0.0115, 10)), mSlot);
      slot.position.set(0, LH * 0.60, 0.0006); lid.add(slot);

      // the two ballot trays: separate yellow parts (not in the print file)
      var mTray = new P.MeshStandardMaterial({ color: 0xe8b23a, roughness: 0.5, metalness: 0 });
      function tray() {
        var g = new P.Group();
        [[0.13, 0.06, 0.004, 0, 0, 0.002], [0.13, 0.004, 0.026, 0, -0.028, 0.013],
         [0.004, 0.06, 0.026, -0.063, 0, 0.013], [0.004, 0.06, 0.026, 0.063, 0, 0.013]].forEach(function (b) {
          var m = new P.Mesh(new P.BoxGeometry(b[0], b[1], b[2]), mTray);
          m.position.set(b[3], b[4], b[5]); m.castShadow = true; m.receiveShadow = true; g.add(m);
        });
        g.visible = false; scene.add(g); return g;
      }
      var trays = [tray(), tray()];
      var trayBase = [], trayQ = new P.Quaternion();
      (function () { // closed-lid frame → tray rest positions
        var Mh = new P.Matrix4().makeRotationX(GAMMA_C).setPosition(0, HB, -DP / 2);
        var Ml = new P.Matrix4().makeTranslation(0, -LH, T);
        var M = Mh.multiply(Ml);
        [-0.151, 0.151].forEach(function (x) { trayBase.push(new P.Vector3(x, 0.112, 0).applyMatrix4(M)); });
        trayQ.setFromAxisAngle(new P.Vector3(1, 0, 0), GAMMA_C);
      })();

      /* ---------- pose for a progress value ---------- */
      var X = new P.Vector3(1, 0, 0), Y = new P.Vector3(0, 1, 0), qa = new P.Quaternion(), qb = new P.Quaternion(), tmp = [0, 0, 0];
      var H_FLAT = [wx(194.6), 0, wz(350.05)], H_SPOT = [-0.72, 0, -0.42], H_FINAL = [0, HB - 0.04, -DP / 2 - 0.0015];
      var L_FLAT = [wx(2126.25), 0, wz(567.4)], L_OPEN = [0, HB, -DP / 2], GAMMA_O = GAMMA_C - 110 * D2R;
      function update(p) {
        var cut = eio(rmp(p, TL.cut));
        mSheet.opacity = 1 - cut; sheet.visible = cut < 0.999;
        mSlot.opacity = cut; mRim.opacity = cut;
        var rest = 0.0015 + 0.004 * cut; // inner faces of the loose pieces rest just above the sheet

        // body wrap
        var lift = eio(rmp(p, TL.lift)), low = eio(rmp(p, TL.lower)), st = eio(rmp(p, TL.stand));
        var yC = lerp(rest + T, 0.64, lift); yC = lerp(yC, DP, low);
        var phi = (-90 + 90 * st) * D2R, pivY = yC - DP;
        wrap.rotation.set(phi, 0, 0);
        wrap.position.set(0, pivY - DP * Math.sin(phi), -DP / 2 + DP * Math.cos(phi));
        var fA = eio(rmp(p, TL.foldA)), fG = eio(rmp(p, TL.foldG)), fS = eio(rmp(p, TL.foldS));
        pivB.rotation.y = -90 * D2R * fS; pivD.rotation.y = 90 * D2R * fS;
        pivA.rotation.y = -90 * D2R * fA;
        pivG.rotation.y = -90 * D2R * fG; pivG.position.z = -T * fG;
        // contact shadow follows the box once it rests on the floor
        blob.material.opacity = 0.95 * low;
        blob.position.z = lerp(-DP / 2 - HB / 2, 0, st);
        blob.scale.set(lerp(0.82, 0.86, st), lerp(1.5, 0.66, st), 1);

        // header: turn, stand up, fold double, drop in behind the box
        var hT = eio(rmp(p, TL.hTurn)), hS = eio(rmp(p, TL.hStand)), hF = eio(rmp(p, TL.hFold)), hP = eio(rmp(p, TL.hPlace));
        qa.setFromAxisAngle(Y, -90 * D2R * (1 - hT)); qb.setFromAxisAngle(X, -90 * D2R * (1 - hS));
        hdr.quaternion.copy(qa).multiply(qb);
        var hm = eio(rmp(p, [TL.hTurn[0], TL.hStand[1]]));
        tmp[0] = lerp(H_FLAT[0], H_SPOT[0], hm); tmp[1] = rest + T + 0.04 * Math.sin(Math.PI * hm); tmp[2] = lerp(H_FLAT[2], H_SPOT[2], hm);
        if (hP > 0) {
          var s0 = [H_SPOT[0], rest + T, H_SPOT[2]];
          bez(s0, [-0.66, 1.0, -0.42], [0, 1.55, -0.153], H_FINAL, hP, tmp);
        }
        hdr.position.set(tmp[0], tmp[1], tmp[2]);
        hPiv.rotation.x = -Math.PI * hF;

        // lid: lift off, fly to the back edge standing open, fold down onto the slant
        var lF = eio(rmp(p, TL.lidFly)), lC = eio(rmp(p, TL.lidClose));
        var f0 = [L_FLAT[0], rest, L_FLAT[2]];
        bez(f0, [0.9, 0.85, -1.2], [0.25, 1.75, -0.45], L_OPEN, lF, tmp);
        lidH.position.set(tmp[0], tmp[1], tmp[2]);
        lidH.rotation.set(lC > 0 ? lerp(GAMMA_O, GAMMA_C, lC) : lerp(-90 * D2R, GAMMA_O, lF), 0, 0);

        // trays drop in from above
        [TL.trayL, TL.trayR].forEach(function (r, i) {
          var s = eout(rmp(p, r)), t = trays[i];
          t.visible = s > 0;
          if (s > 0) { t.position.copy(trayBase[i]); t.position.y += 1.25 * (1 - s); t.quaternion.copy(trayQ); }
        });
      }

      /* ---------- camera ---------- */
      var tanH = Math.tan(15 * D2R), chan = null;
      function fitD(k) { return Math.max(k.fh / tanH, k.fw / (tanH * cam.aspect)) * 1.03; }
      function splines() {
        var xs = KEYS.map(function (k) { return k.p; });
        function ch(f) { return mono(xs, KEYS.map(f)); }
        chan = {
          tx: ch(function (k) { return k.t[0]; }), ty: ch(function (k) { return k.t[1]; }), tz: ch(function (k) { return k.t[2]; }),
          az: ch(function (k) { return k.az; }), el: ch(function (k) { return k.el; }), d: ch(fitD)
        };
      }
      var fv = new P.Vector3();
      function fitDist(tx, ty, tz, az, el) {
        var ux = Math.cos(el) * Math.sin(az), uy = Math.sin(el), uz = Math.cos(el) * Math.cos(az), ce = Math.cos(el) || 1e-6;
        var rx = uz / ce, rz = -ux / ce;                                   // camera right (horizontal)
        var vx = rz * uy, vy = rx * uz - rz * ux, vz = -rx * uy;           // camera up
        var kx = tanH * cam.aspect * 0.94, ky = tanH * 0.94, best = 0;
        scene.updateMatrixWorld();
        for (var i = 0; i < FIT.length; i++) {
          var f = FIT[i];
          if (!f[0].visible || (f[2] && f[2].opacity < 0.05)) continue;
          for (var j = 0; j < f[1].length; j++) {
            fv.set(f[1][j][0], f[1][j][1], 0).applyMatrix4(f[0].matrixWorld);
            var x = fv.x - tx, y = fv.y - ty, z = fv.z - tz;
            var need = x * ux + y * uy + z * uz + Math.max(Math.abs(x * rx + z * rz) / kx, Math.abs(x * vx + y * vy + z * vz) / ky);
            if (need > best) best = need;
          }
        }
        return best;
      }
      var yaw = 0, yawT = 0, pitch = 0, pitchT = 0;
      function placeCam(p) {
        var w = c01((p - 0.70) / 0.05); w = w * w * (3 - 2 * w);
        var az = (chan.az(p) + yaw * w) * D2R, el2 = (chan.el(p) + pitch * w) * D2R, d = chan.d(p);
        var tx = chan.tx(p), ty = chan.ty(p), tz = chan.tz(p);
        d = Math.max(d, fitDist(tx, ty, tz, az, el2)); // never so close that a piece leaves the frame
        cam.position.set(tx + d * Math.cos(el2) * Math.sin(az), ty + d * Math.sin(el2), tz + d * Math.cos(el2) * Math.cos(az));
        cam.lookAt(tx, ty, tz);
      }

      /* ---------- sizing, scroll, render on demand ---------- */
      var stickyTop = 0;
      function resize() {
        var w = gl.clientWidth, h = gl.clientHeight;
        if (!w || !h) return;
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.setSize(w, h, false);
        cam.aspect = w / h; cam.updateProjectionMatrix();
        splines();
        stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
        dirty = true; kick();
      }
      function scrollP() {
        var r = el.getBoundingClientRect(), range = r.height - stage.offsetHeight;
        return range > 1 ? c01((stickyTop - r.top) / range) : 0;
      }
      var p0 = statik ? STATIC_P : forced ? FORCE_P : 0;
      var pCur = p0, pT = p0, active = false, ready = false, dirty = true, raf = 0, last = 0, dragging = false;
      function frame(now) {
        raf = 0;
        if (!active || !ready || dead) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
        if (!statik && !forced) pT = scrollP();
        var moving = false;
        if (Math.abs(pT - pCur) > 0.0002) { pCur += (pT - pCur) * (1 - Math.exp(-dt * 9)); moving = true; }
        else if (pCur !== pT) { pCur = pT; moving = true; }
        if (Math.abs(yawT - yaw) > 0.02 || Math.abs(pitchT - pitch) > 0.02) {
          var e = rm ? 1 : 1 - Math.exp(-dt * 8);
          yaw += (yawT - yaw) * e; pitch += (pitchT - pitch) * e; moving = true;
        }
        if (moving || dirty) {
          setStep(pCur); update(pCur); placeCam(pCur);
          renderer.render(scene, cam); dirty = false;
        }
        if (moving || dragging) raf = requestAnimationFrame(frame); else last = 0;
      }
      function kick() { if (!raf && active && ready && !dead) raf = requestAnimationFrame(frame); }

      if (!statik && !forced) window.addEventListener('scroll', kick, { passive: true });
      if ('ResizeObserver' in window) new ResizeObserver(resize).observe(gl);
      else window.addEventListener('resize', resize);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          var was = active;
          active = es.some(function (e) { return e.isIntersecting; });
          if (active && !was && ready && !statik && !forced) pCur = pT = scrollP(); // re-entering: no replayed fold
          if (active) { dirty = true; kick(); }
        }, { rootMargin: '20% 0px 20% 0px' }).observe(el);
      } else active = true;

      // drag to turn, once assembled (pointer devices only)
      if (canDrag) {
        var px = 0, py = 0, used = false;
        canvas.addEventListener('pointerdown', function (e) {
          if (pCur < DONE - 0.01 || e.button !== 0) return;
          dragging = true; px = e.clientX; py = e.clientY;
          try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
          el.classList.add('pi-urne--grabbing'); e.preventDefault(); kick();
        });
        canvas.addEventListener('pointermove', function (e) {
          if (!dragging) return;
          yawT = clamp(yawT - (e.clientX - px) * 0.35, -70, 70);
          pitchT = clamp(pitchT + (e.clientY - py) * 0.12, -7, 12);
          px = e.clientX; py = e.clientY;
          if (!used) { used = true; el.classList.add('pi-urne--dragged'); }
          kick();
        });
        var up = function () { if (!dragging) return; dragging = false; el.classList.remove('pi-urne--grabbing'); kick(); };
        canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
      }

      // upload textures one per frame, compile shaders off the main path, then reveal
      resize();
      update(pCur); placeCam(pCur);
      var ti = 0;
      (function upNext() {
        if (dead) return;
        if (ti < texs.length) { renderer.initTexture(texs[ti++]); requestAnimationFrame(upNext); return; }
        var c = renderer.compileAsync ? renderer.compileAsync(scene, cam) : Promise.resolve();
        c.catch(function () {}).then(function () {
          if (dead) return;
          ready = true;
          if (!statik && !forced) pCur = pT = scrollP();
          setStep(pCur); update(pCur); placeCam(pCur);
          renderer.render(scene, cam); dirty = false;
          el.classList.add('pi-urne--ready');
          el.setAttribute('data-urne', 'ready');
          if (forced) el.urneSetP = function (v) { pT = pCur = c01(+v || 0); dirty = true; kick(); }; // ?p= inspection hook
          kick();
        });
      })();
    }
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-pi="urne"]'), setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
