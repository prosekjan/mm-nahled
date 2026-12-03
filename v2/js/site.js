/* MMautoopravna – shared behaviour */

/* Reload always starts at the top: drop a leftover #hash (e.g. #kontakt)
   and don't restore the old scroll position. Links from other pages
   (index.html#kontakt) still jump to their section. */
(function () {
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (!nav || nav.type !== 'reload') return;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  var top = function () { window.scrollTo(0, 0); };
  top();
  window.addEventListener('load', top);
})();

/* In-page anchors scroll smoothly without writing #hash into the URL,
   so a later reload doesn't jump back down. */
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href').length < 2) return;
  var t = document.getElementById(a.getAttribute('href').slice(1));
  if (!t) return;
  e.preventDefault();
  t.scrollIntoView({ behavior: 'smooth' });
});

/* Lightbox: [data-lb-src] items form galleries grouped by data-lb-group.
   Any [data-lb-open="group"] element opens that group at data-lb-index. */
(function () {
  var groups = {};
  document.querySelectorAll('[data-lb-src]').forEach(function (el) {
    var g = el.dataset.lbGroup || 'default';
    (groups[g] = groups[g] || []).push(el);
  });
  if (!Object.keys(groups).length) return;

  var dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.innerHTML =
    '<figure><img alt=""><figcaption><span class="lb-cap"></span><span class="lb-n"></span></figcaption></figure>' +
    '<button class="lb-btn lb-prev cham" aria-label="Předchozí fotka">←</button>' +
    '<button class="lb-btn lb-next cham" aria-label="Další fotka">→</button>' +
    '<button class="lb-btn lb-close cham" aria-label="Zavřít">✕</button>';
  document.body.appendChild(dlg);

  var img = dlg.querySelector('img'), cap = dlg.querySelector('.lb-cap'), num = dlg.querySelector('.lb-n');
  var cur = [], i = 0;

  function show(k) {
    i = (k + cur.length) % cur.length;
    var el = cur[i];
    img.src = el.dataset.lbSrc;
    img.alt = el.dataset.lbCap || '';
    cap.textContent = el.dataset.lbCap || '';
    num.textContent = (i + 1) + ' / ' + cur.length;
  }
  function open(group, k) {
    cur = groups[group] || [];
    if (!cur.length) return;
    show(k || 0);
    dlg.showModal();
  }

  Object.keys(groups).forEach(function (g) {
    groups[g].forEach(function (el, k) {
      el.addEventListener('click', function (e) { e.preventDefault(); open(g, k); });
    });
  });
  document.querySelectorAll('[data-lb-open]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      open(el.dataset.lbOpen, +(el.dataset.lbIndex || 0));
    });
  });

  dlg.querySelector('.lb-prev').addEventListener('click', function () { show(i - 1); });
  dlg.querySelector('.lb-next').addEventListener('click', function () { show(i + 1); });
  dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
})();
