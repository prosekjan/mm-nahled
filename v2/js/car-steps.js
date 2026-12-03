/* MMautoopravna – the drawn car in "Jak to probíhá": drives with scroll, the scene pins on tall enough screens. */
(function () {
  'use strict';
  var run = document.querySelector('.stage-run');
  if (!run || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var section = run.closest('section');
  var stage = run.querySelector('.stage');
  var pin = run.querySelector('.stage__pin');
  var head = pin.querySelector('.head');
  var track = run.querySelector('.cartrack');
  var car = run.querySelector('.cartrack__car');
  var wrap = run.querySelector('.steps-wrap');
  var steps = run.querySelectorAll('.steps > li');
  var cta = run.querySelector('.steps-cta');
  var spins = car.querySelectorAll('.car__spin');
  var layer = {
    damage: car.querySelector('.car__damage'),
    primer: car.querySelector('.car__primer'),
    clean: car.querySelector('.car__clean')
  };

  var visible = false, wasOff = true, first = true, running = false, lastT = 0;
  var target = 0, cur = 0, prevCur = 0, still, pinTop = 0, pinOffset = 0, fixed = false, snapped = false;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ramp(p, a, b) { return clamp((p - a) / (b - a)); }
  function px(v) { return parseFloat(v) || 0; }

  run.classList.add('is-live');

  // pin tier: full (whole scene), compact (scene without the heading) or none; recomputed on resize
  function checkPin() {
    var hdr = px(getComputedStyle(document.documentElement).getPropertyValue('--hdr'));
    var avail = innerHeight - hdr;
    run.classList.remove('is-pin', 'is-compact');
    if (head.parentNode !== pin) pin.insertBefore(head, pin.firstChild);
    var tier = 'none';
    if (innerWidth >= 640) {
      if (pin.offsetHeight + 32 <= avail) tier = 'full';
      else {
        stage.insertBefore(head, pin);                      // heading back into normal flow above the pinned box
        if (pin.offsetHeight + 32 <= avail) tier = 'compact';
        else pin.insertBefore(head, pin.firstChild);
      }
    }
    if (tier !== 'none') {
      pinTop = hdr + (avail - pin.offsetHeight) / 2;        // even free space above and below
      run.style.setProperty('--pin-top', pinTop.toFixed(1) + 'px');
      run.classList.add('is-pin');
      if (tier === 'compact') run.classList.add('is-compact');
      pinOffset = tier === 'compact' ? head.offsetHeight + px(getComputedStyle(head).marginBottom) : 0;
    }
  }

  function measure() {
    if (run.classList.contains('is-pin')) {
      var travel = px(getComputedStyle(stage, '::after').height);
      // the last 12% of the travel holds the finished scene before it unpins
      target = clamp((pinTop - (run.getBoundingClientRect().top + pinOffset)) / (0.88 * travel));
    } else {
      var h = innerHeight;
      target = clamp((0.85 * h - wrap.getBoundingClientRect().top) / (0.5 * h));
    }
  }

  function render() {
    var p = cur;
    var cw = car.offsetWidth;
    var x = p * (track.clientWidth - cw);
    car.style.transform = 'translate3d(' + x.toFixed(1) + 'px,5.3%,0)';

    // wheels roll without slipping: on-screen radius = carWidth * 34/480; positive = clockwise = rightward
    var deg = x / (2 * Math.PI * cw * 34 / 480) * 360;
    for (var w = 0; w < spins.length; w++) spins[w].setAttribute('transform', 'rotate(' + deg.toFixed(1) + ')');

    // repair at step 4. The crushed front is shorter than the straight one, so two front layers are never
    // see-through at once: straight primer front grows in underneath (.72–.76), the crushed front fades away
    // on top of it (.76–.80), the paint fades in over the primer (.88–.96).
    var a = ramp(p, 0.72, 0.76), b = ramp(p, 0.76, 0.80), c = ramp(p, 0.88, 0.96);
    layer.primer.style.opacity = (p >= 0.96 ? 0 : a).toFixed(3);
    layer.damage.style.opacity = (1 - b).toFixed(3);
    layer.clean.style.opacity = c.toFixed(3);

    // repair moment (sheen + sparks, time-based CSS), once per pass; re-armed when scrolled back below .86.
    // Not on the snapped first update when the page loads already past the section.
    if (!fixed && p >= 0.96) { fixed = true; if (!snapped) car.classList.add('is-fixed'); }
    else if (fixed && p < 0.86) { fixed = false; car.classList.remove('is-fixed'); }

    var i = p >= 1 ? 4 : Math.min(3, Math.floor(p * 4));
    for (var s = 0; s < steps.length; s++) {
      steps[s].classList.toggle('is-on', s === i);
      steps[s].classList.toggle('is-done', s < i);
    }
    if (p >= 0.98) cta.classList.add('is-in');      // one-way

    // moving: puffs and body bob while the car is actually moving, off 160 ms after the last moving frame
    if (Math.abs(cur - prevCur) > 0.0004) {
      car.classList.add('is-moving');
      clearTimeout(still);
      still = setTimeout(function () { car.classList.remove('is-moving'); }, 160);
    }
    prevCur = cur;
  }

  // one smoothing step: exponential approach with a 0.22 s time constant; snaps on the first update
  // and after the section has been off screen
  function step(dt) {
    measure();
    snapped = first;                                // the load-time snap must not fire the repair moment
    if (first || wasOff) { cur = target; prevCur = cur; first = false; wasOff = false; }
    else cur += (target - cur) * (1 - Math.exp(-Math.min(dt, 0.05) / 0.22));
    if (Math.abs(target - cur) <= 0.0005) cur = target;
    render();
    return cur;
  }
  function frame(t) {
    var dt = lastT ? (t - lastT) / 1000 : 1 / 60;
    lastT = t;
    step(dt);
    if (visible && cur !== target) requestAnimationFrame(frame);
    else { running = false; lastT = 0; }
  }
  function kick() { if (!running) { running = true; lastT = 0; requestAnimationFrame(frame); } }

  checkPin();
  new IntersectionObserver(function (e) {
    visible = e[0].isIntersecting;
    if (visible) kick(); else wasOff = true;
  }).observe(section);
  addEventListener('scroll', function () { if (visible) kick(); }, { passive: true });
  addEventListener('resize', function () { checkPin(); if (visible) kick(); });
  step(0);
})();
