/* Fox on the Run – Delivery · lockeres Auftauchen von Elementen und Bildern */
(function () {
  var RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var REIN = '.zeile, .kacheln .kachel, .raster .kachel, #ordner button, .lk, .gruppe h2, #fotos .foto';
  var BG = '.thumb, .kacheln .kachel .bild, .raster .kachel';
  var CONTAINER = '#liste, #ordner, #fotos, #links, #raster';
  var gesehen = new Set(), geladen = new Set();

  function schluessel(el) {
    return el.dataset.id || el.style.backgroundImage || (el.querySelector('.bild') || {}).style?.backgroundImage || el.textContent.trim().slice(0, 80);
  }

  // Elemente, die in Sicht kommen, nacheinander einblenden
  var welle = 0, welleZeit = 0;
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var jetzt = performance.now();
      if (jetzt - welleZeit > 120) welle = 0;
      welleZeit = jetzt;
      var el = e.target;
      el.style.transitionDelay = Math.min(welle++, 14) * 45 + 'ms';
      requestAnimationFrame(function () { el.classList.add('sicht'); });
      setTimeout(function () { el.classList.remove('rein', 'sicht'); el.style.transitionDelay = ''; }, 1600);
    });
  }, { rootMargin: '0px 0px -4% 0px' }) : null;

  function bgBild(el) {
    var m = /url\(["']?(.*?)["']?\)/.exec(el.style.backgroundImage || '');
    if (!m) return;
    var url = m[1];
    if (geladen.has(url)) return;
    el.classList.add('ladebild', 'bgbild');
    var i = new Image();
    i.onload = i.onerror = function () { geladen.add(url); el.classList.add('da'); };
    i.src = url;
  }

  function bild(img) {
    if (img.complete && img.naturalWidth) { img.classList.add('da'); return; }
    img.addEventListener('load', function () { img.classList.add('da'); }, { once: true });
    img.addEventListener('error', function () { img.classList.add('da'); }, { once: true });
  }

  function pruefe(node) {
    if (node.nodeType !== 1) return;
    var liste = node.matches && node.matches(REIN) ? [node] : [];
    if (node.querySelectorAll) liste = liste.concat([].slice.call(node.querySelectorAll(REIN)));
    liste.forEach(function (el) {
      if (!el.closest(CONTAINER)) return;            // z. B. Ziehkopien beim Sortieren
      var k = schluessel(el);
      if (RUHIG || !io || gesehen.has(k)) return;
      gesehen.add(k);
      el.classList.add('rein');
      io.observe(el);
    });
    var bgs = node.matches && node.matches(BG) ? [node] : [];
    if (node.querySelectorAll) bgs = bgs.concat([].slice.call(node.querySelectorAll(BG)));
    bgs.forEach(bgBild);
    var imgs = node.tagName === 'IMG' ? [node] : [].slice.call(node.querySelectorAll ? node.querySelectorAll('.foto img') : []);
    imgs.forEach(bild);
  }

  new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(pruefe); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
