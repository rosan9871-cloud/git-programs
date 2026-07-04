/**
 * Wild Photography — Studio Shodwe
 * script.js
 *
 * Features:
 *  · Directional slide transitions (enter-from / exit-to)
 *  · Auto-play with animated progress bar
 *  · Dot + arrow button navigation
 *  · Keyboard (← →) support
 *  · Touch / swipe support
 *  · Pause on hover or focus
 *  · "Start Again" button on outro slide
 *  · Per-slide accent colour via CSS custom property on <body>
 *  · Full ARIA state management
 */

'use strict';

/* ══════════════════════════════════════════
   CONFIG
══════════════════════════════════════════ */
const AUTOPLAY_MS  = 6500;   // dwell time per slide
const LOCK_MS      = 900;    // guard against rapid clicks (≥ CSS transition duration)
const SWIPE_THRESH = 55;     // px minimum swipe distance

/* ══════════════════════════════════════════
   DOM
══════════════════════════════════════════ */
const slideshow    = document.getElementById('slideshow');
const slides       = Array.from(document.querySelectorAll('.slide'));
const dots         = Array.from(document.querySelectorAll('.dot'));
const btnPrev      = document.getElementById('btnPrev');
const btnNext      = document.getElementById('btnNext');
const btnRestart   = document.getElementById('btnRestart');
const progressFill = document.getElementById('progressFill');

const TOTAL = slides.length;   // 5 (4 animals + outro)

/* ══════════════════════════════════════════
   STATE
══════════════════════════════════════════ */
let current   = 0;
let locked    = false;
let autoTimer = null;
let touchX    = 0;

/* ══════════════════════════════════════════
   ACCENT SYNC
   Reads --clr-accent from the active slide's
   computed style and mirrors it onto <body>
   so the header icon, progress bar, and
   controls all adopt the per-animal colour.
══════════════════════════════════════════ */
function syncAccent(slideEl) {
  const accent  = getComputedStyle(slideEl).getPropertyValue('--clr-accent').trim();
  const accent2 = getComputedStyle(slideEl).getPropertyValue('--clr-accent2').trim();
  if (accent) {
    document.body.style.setProperty('--clr-accent', accent);
    document.body.style.setProperty('--clr-accent2', accent2 || accent);
  }
}

/* ══════════════════════════════════════════
   CORE TRANSITION
══════════════════════════════════════════ */
function goTo(target, dir = 'next') {
  if (locked || target === current) return;
  locked = true;

  const prev = current;
  current = target;

  const enterClass = dir === 'next' ? 'slide--enter-right' : 'slide--enter-left';
  const exitClass  = dir === 'next' ? 'slide--exit-left'   : 'slide--exit-right';

  /* 1. Prime incoming slide off-screen */
  slides[current].classList.add(enterClass);

  /* 2. Double-rAF so browser registers start state before animating */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {

      /* Exit old slide */
      slides[prev].classList.remove('slide--active');
      slides[prev].classList.add(exitClass);
      slides[prev].setAttribute('aria-hidden', 'true');

      /* Enter new slide */
      slides[current].classList.remove(enterClass);
      slides[current].classList.add('slide--active');
      slides[current].removeAttribute('aria-hidden');

      /* Sync accent colour to new slide */
      syncAccent(slides[current]);

      /* Update dots */
      dots.forEach((dot, i) => {
        const active = i === current;
        dot.classList.toggle('dot--active', active);
        dot.setAttribute('aria-selected', String(active));
      });
    });
  });

  /* 3. Restart progress bar */
  resetProgress();

  /* 4. Clean up & release lock */
  setTimeout(() => {
    slides[prev].classList.remove(exitClass);
    locked = false;
  }, LOCK_MS);
}

/* ══════════════════════════════════════════
   DIRECTION HELPERS
══════════════════════════════════════════ */
function next() {
  const target = (current + 1) % TOTAL;
  goTo(target, 'next');
}

function prev() {
  const target = (current - 1 + TOTAL) % TOTAL;
  goTo(target, 'prev');
}

/* ══════════════════════════════════════════
   PROGRESS BAR
══════════════════════════════════════════ */
function resetProgress() {
  /* Snap to 0 without animation */
  progressFill.style.transition = 'none';
  progressFill.style.width = '0%';

  /* Then animate to 100% over AUTOPLAY_MS */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      progressFill.style.transition = `width ${AUTOPLAY_MS}ms linear`;
      progressFill.style.width = '100%';
    });
  });
}

function freezeProgress() {
  const w = getComputedStyle(progressFill).width;
  progressFill.style.transition = 'none';
  progressFill.style.width = w;
}

/* ══════════════════════════════════════════
   AUTO-PLAY
══════════════════════════════════════════ */
function startAuto() {
  stopAuto();
  /* Don't auto-advance past the outro */
  if (current === TOTAL - 1) return;
  resetProgress();
  autoTimer = setInterval(() => {
    /* Stop auto-play on the outro slide */
    if (current === TOTAL - 2) {
      next();   // go to outro once
      stopAuto();
    } else if (current < TOTAL - 1) {
      next();
    }
  }, AUTOPLAY_MS);
}

function stopAuto() {
  if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  freezeProgress();
}

/* ══════════════════════════════════════════
   EVENT LISTENERS
══════════════════════════════════════════ */

/* Arrow buttons */
btnNext.addEventListener('click', () => { next(); startAuto(); });
btnPrev.addEventListener('click', () => { prev(); startAuto(); });

/* Dot buttons */
dots.forEach((dot, i) => {
  dot.addEventListener('click', () => {
    const dir = i > current ? 'next' : 'prev';
    goTo(i, dir);
    startAuto();
  });
});

/* Outro restart button */
if (btnRestart) {
  btnRestart.addEventListener('click', () => {
    goTo(0, 'prev');
    startAuto();
  });
}

/* Keyboard navigation */
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { next(); startAuto(); }
  if (e.key === 'ArrowLeft')  { prev(); startAuto(); }
});

/* Pause on hover */
slideshow.addEventListener('mouseenter', stopAuto);
slideshow.addEventListener('mouseleave', () => {
  if (current < TOTAL - 1) startAuto();
});

/* Pause when focus enters the slideshow area */
slideshow.addEventListener('focusin', stopAuto);
slideshow.addEventListener('focusout', (e) => {
  if (!slideshow.contains(e.relatedTarget) && current < TOTAL - 1) startAuto();
});

/* Touch / swipe */
slideshow.addEventListener('touchstart', (e) => {
  touchX = e.changedTouches[0].clientX;
  stopAuto();
}, { passive: true });

slideshow.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > SWIPE_THRESH) {
    dx < 0 ? next() : prev();
  }
  if (current < TOTAL - 1) startAuto();
}, { passive: true });

/* ══════════════════════════════════════════
   INIT
══════════════════════════════════════════ */
function init() {
  /* Ensure only slide 0 is visible */
  slides.forEach((s, i) => {
    if (i === 0) {
      s.classList.add('slide--active');
      s.removeAttribute('aria-hidden');
    } else {
      s.classList.remove('slide--active');
      s.setAttribute('aria-hidden', 'true');
    }
  });

  /* Sync accent for first slide */
  syncAccent(slides[0]);

  /* Ensure first dot is active */
  dots[0].classList.add('dot--active');
  dots[0].setAttribute('aria-selected', 'true');

  /* Slight delay so images can begin loading */
  setTimeout(startAuto, 700);
}

init();
