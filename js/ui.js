/* Design demo only – two tiny behaviours the new layout needs.
   Lightbox, count-up and anchor scrolling come from js/site.js. */

/* Phone/tablet menu: the button toggles the nav panel, a tap on a link closes it. */
(function () {
  var hdr = document.querySelector('.hdr');
  var btn = hdr && hdr.querySelector('.hdr__menu');
  if (!btn) return;
  function set(open) {
    hdr.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
  }
  btn.addEventListener('click', function () { set(!hdr.classList.contains('is-open')); });
  hdr.querySelector('.nav').addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();

/* "Služby" submenu: opens on hover and keyboard focus (CSS), the chevron button toggles it for touch,
   Escape or a tap outside closes it. */
(function () {
  var sub = document.querySelector('.nav__sub');
  var tog = sub && sub.querySelector('.nav__tog');
  if (!tog) return;
  function set(open) {
    sub.classList.toggle('is-open', open);
    sub.classList.toggle('is-closed', !open && sub.matches(':hover, :focus-within'));
    tog.setAttribute('aria-expanded', open);
  }
  tog.addEventListener('click', function () { set(!sub.classList.contains('is-open')); });
  sub.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (sub.classList.contains('is-open') || sub.matches(':focus-within'))) { set(false); tog.focus(); } });
  sub.addEventListener('mouseleave', function () { sub.classList.remove('is-closed'); });
  sub.addEventListener('focusout', function (e) { if (!sub.contains(e.relatedTarget)) { sub.classList.remove('is-closed'); if (sub.classList.contains('is-open')) set(false); } });
  document.addEventListener('click', function (e) { if (!sub.contains(e.target) && sub.classList.contains('is-open')) set(false); });
})();

/* Before/after: the range input drives one CSS variable on .cmp. */
document.querySelectorAll('.cmp').forEach(function (cmp) {
  var r = cmp.querySelector('input[type=range]');
  r.addEventListener('input', function () { cmp.style.setProperty('--p', r.value + '%'); });
});
