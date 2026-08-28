/* GymOS proposal — walkthrough controller.
   The stage is pinned with CSS `position: sticky`; this file only decides
   which screen is showing. No layout is written from JS. */

(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- nav */

  const navWrap = document.getElementById('navWrap');
  if (navWrap) {
    const onNav = () => navWrap.classList.toggle('is-stuck', window.scrollY > 8);
    window.addEventListener('scroll', onNav, { passive: true });
    onNav();
  }

  /* ------------------------------------------------------------ reveals */

  const revealables = document.querySelectorAll('.reveal');
  if (revealables.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealables.forEach((el) => el.classList.add('in'));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -12% 0px', threshold: 0.15 }
      );
      revealables.forEach((el) => io.observe(el));
    }
  }

  /* -------------------------------------------------------- walkthrough */

  const steps = Array.from(document.querySelectorAll('.step'));
  const screens = new Map(
    Array.from(document.querySelectorAll('.screen')).map((el) => [el.dataset.screen, el])
  );
  const callout = document.getElementById('callout');
  const calloutText = document.getElementById('calloutText');
  const stageIndex = document.getElementById('stageIndex');
  const stageName = document.getElementById('stageName');

  if (!steps.length || !screens.size) return;

  let activeStep = null;
  let activeScreen = null;
  let spotlit = null;
  let swapTimer = 0;
  let spotTimer = 0;

  function activate(step) {
    if (step === activeStep) return;
    activeStep = step;

    steps.forEach((s) => s.classList.toggle('is-active', s === step));

    const screen = screens.get(step.dataset.screen);
    if (!screen) return;

    if (activeScreen && activeScreen !== screen) activeScreen.classList.remove('is-active');
    screen.classList.add('is-active');
    activeScreen = screen;

    // stage badge
    const position = steps.indexOf(step) + 1;
    if (stageIndex) stageIndex.textContent = String(position).padStart(2, '0');
    if (stageName) {
      const heading = step.querySelector('h3');
      stageName.textContent = heading ? heading.textContent : '';
    }

    // spotlight the element the note is about
    clearTimeout(spotTimer);
    if (spotlit) {
      spotlit.classList.remove('spotlight');
      spotlit = null;
    }
    const targetKey = step.dataset.target;
    if (targetKey) {
      const target = screen.querySelector('[data-spot="' + targetKey + '"]');
      if (target) {
        spotTimer = setTimeout(() => {
          if (activeStep === step) {
            target.classList.add('spotlight');
            spotlit = target;
          }
        }, 260);
      }
    }

    // swap the callout: fade out, replace, fade back in
    if (!callout || !calloutText) return;
    clearTimeout(swapTimer);
    const note = step.dataset.note || '';

    const paint = () => {
      if (activeStep !== step) return;
      calloutText.innerHTML = note;
      callout.classList.toggle('show', note !== '');
    };

    if (callout.classList.contains('show') && !reduceMotion) {
      callout.classList.remove('show');
      swapTimer = setTimeout(paint, 180);
    } else {
      paint();
    }
  }

  /* Pick the step whose block straddles the reading line. Reading the
     line off the sticky stage keeps text and visual in agreement at any
     viewport height. */
  function currentStep() {
    const line = window.innerHeight * (window.innerWidth <= 1040 ? 0.62 : 0.5);
    let found = steps[0];
    for (const step of steps) {
      if (step.getBoundingClientRect().top <= line) found = step;
    }
    // At the very bottom of the page the last step can never cross the
    // line on short pages — pin it explicitly.
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48;
    return atBottom ? steps[steps.length - 1] : found;
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      activate(currentStep());
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  // First paint: force the initial callout in without a swap.
  activeStep = null;
  activate(currentStep());
})();
