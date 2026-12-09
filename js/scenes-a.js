/* Pro-Inter case page — scenes A (s-brand, s-social, s-ads, s-campaign).
   1. Brand: each rule phrase in the sentence lights when its piece arrives (IntersectionObserver).
   2. Social: the five content lines light in turn as the list passes the reading line; the matching post is lit
      (one scroll handler, via the page's single rAF loop PI.onFrame).
   Off under ?shot=1, reduced motion and without JS: CSS then shows everything lit. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  /* ads: set the paragraph's top padding so its first line sits level with the chart's first row name */
  function alignAds() {
    var text = doc.querySelector('.sa-a1-text'), chart = doc.querySelector('.sa-a1-chart');
    if (!text || !chart) return;
    var name = chart.querySelector('.pi-ads__row .pi-ads__name');
    if (!name || window.innerWidth <= 1100) { text.style.removeProperty('--sa-row1'); return; }
    var p = text.querySelector('p'), lh = p ? parseFloat(getComputedStyle(p).lineHeight) : 0;
    var nh = parseFloat(getComputedStyle(name).lineHeight) || name.offsetHeight;
    // match the two lines' centres
    // layout offsets (not rects) so entrance transforms on the chart do not skew the measurement
    var y = 0, n = name;
    while (n && n !== chart && chart.contains(n)) { y += n.offsetTop; n = n.offsetParent; }
    if (n !== chart) { var cy = 0, c = chart; while (c) { cy += c.offsetTop; c = c.offsetParent; } var ny = 0; n = name; while (n) { ny += n.offsetTop; n = n.offsetParent; } y = ny - cy; }
    var off = y + (nh - lh) / 2;
    text.style.setProperty('--sa-row1', Math.max(0, Math.round(off)) + 'px');
  }
  function bootAds() {
    alignAds();
    window.addEventListener('resize', function () { clearTimeout(bootAds.t); bootAds.t = setTimeout(alignAds, 180); });
    window.addEventListener('load', alignAds);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(alignAds);
  }

  function init() {
    setTimeout(bootAds, 0); // after the ads device has built its rows (it initialises on DOMContentLoaded too)
    var anim = root.classList.contains('anim');
    if (!anim) return;

    /* 1 — brand rules */
    var pieces = $$('[data-sa-rule]');
    if (pieces.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          // light this rule and every rule before it (a jump past a piece still leaves the sentence complete)
          var upto = pieces.indexOf(e.target);
          for (var i = 0; i <= upto; i++) {
            var k = pieces[i].getAttribute('data-sa-rule');
            $$('.sa-rule[data-k="' + k + '"]').forEach(function (s) { s.classList.add('is-lit'); });
            io.unobserve(pieces[i]);
          }
        });
      }, { rootMargin: '0px 0px -30% 0px', threshold: 0.35 });
      pieces.forEach(function (p) { io.observe(p); });
    } else {
      $$('.sa-rule').forEach(function (s) { s.classList.add('is-lit'); });
    }

    /* 2 — social content lines */
    var list = doc.querySelector('.sa-lines');
    var posts = doc.querySelector('.sa-s2-posts');
    if (list && window.PI && window.PI.onFrame) {
      var rows = $$('li', list), figs = posts ? $$('figure[data-line]', posts) : [], cur = -2;
      list.classList.add('is-live');
      if (posts) posts.classList.add('is-live');
      window.PI.onFrame(function (st) {
        var line = st.vh * 0.62, idx = -1;
        for (var i = 0; i < rows.length; i++) {
          if (rows[i].getBoundingClientRect().top < line) idx = i;
        }
        // before the list reaches the reading line the first row waits lit; after it, the last stays lit
        if (idx < 0) idx = 0;
        if (idx === cur) return false;
        cur = idx;
        var name = rows[idx].getAttribute('data-line');
        rows.forEach(function (r, j) { r.classList.toggle('is-on', j === idx); });
        var any = false;
        figs.forEach(function (f) { var on = f.getAttribute('data-line') === name; f.classList.toggle('is-on', on); if (on) any = true; });
        if (posts) posts.classList.toggle('is-live', any);
        return false;
      });
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
