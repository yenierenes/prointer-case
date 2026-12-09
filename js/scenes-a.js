/* Pro-Inter case page — scenes A (s-brand, s-social, s-ads, s-campaign).
   1. Brand: each rule phrase in the sentence lights when its piece arrives (IntersectionObserver).
   2. Social: the five content lines light in turn as the list passes the reading line; the matching post is lit
      (one scroll handler, via the page's single rAF loop PI.onFrame).
   3. Campaign: sizes the text column to the card for the sticky hand-over.
   Motion off under ?shot=1, reduced motion and without JS: CSS then shows everything lit. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  /* campaign beat 1: the text column is exactly as tall as the card, so the card's sticky run ends at the moment the
     text reaches the same sticky line (smooth hand-over). Layout-only; runs in every mode. */
  function bootCard() {
    var row = doc.querySelector('.sa-c1'), card = doc.querySelector('.sa-c1-dev');
    if (!row || !card) return;
    function set() { row.style.setProperty('--sa-card', card.offsetHeight + 'px'); }
    set();
    if ('ResizeObserver' in window) new ResizeObserver(set).observe(card);
    window.addEventListener('resize', set);
    window.addEventListener('load', set);
  }

  function init() {
    setTimeout(bootCard, 0); // after the campaign device has built its card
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
