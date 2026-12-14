function carousel(hero) {
  const slides = [...hero.querySelectorAll('.slide')];
  const controls = hero.querySelector('.controls');
  if (!controls || slides.length < 2) return;
  const numbers = controls.querySelectorAll('[data-slide]');
  const pause = controls.querySelector('#pause');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, paused = false, timer;
  let mouseInside = false, keyboardFocus = false;
  function schedule() {
    clearTimeout(timer);
    pause.hidden = motion.matches;
    pause.classList.toggle('paused', paused);
    pause.setAttribute('aria-label', paused ? pause.dataset.play : pause.dataset.pause);
    if (paused || document.hidden || motion.matches || mouseInside || keyboardFocus) return;
    timer = setTimeout(() => show(index + 1), 4000);
  }
  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.inert = i !== index;
      slide.setAttribute('aria-hidden', String(slide.inert));
      slide.classList.toggle('active', i === index);
      numbers[i].setAttribute('aria-pressed', String(i === index));
    });
    schedule();
  }
  controls.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (e.detail > 0) keyboardFocus = false;
    if (button === pause) {
      paused = !paused;
      schedule();
    } else show(button.dataset.step ? index + Number(button.dataset.step) : Number(button.dataset.slide));
  });
  // Touch may leave both :hover and a focused button behind.
  hero.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    mouseInside = true;
    schedule();
  });
  hero.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    mouseInside = false;
    schedule();
  });
  hero.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') mouseInside = false;
    keyboardFocus = false;
    schedule();
  });
  hero.addEventListener('focusin', e => {
    keyboardFocus = e.target.matches(':focus-visible');
    schedule();
  });
  hero.addEventListener('focusout', () => {
    if (!keyboardFocus) return;
    keyboardFocus = false;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  controls.hidden = false;
  show(0);
}

const hero = document.querySelector('#hero');
if (hero) {
  carousel(hero);
  const photos = document.querySelectorAll('.gallery figure');
  const choices = document.querySelectorAll('.choice');
  choices.forEach((row, i) => {
    const button = row.querySelector('button');
    button.hidden = false;
    function select() {
      photos.forEach((photo, j) => {
        photo.hidden = j !== i;
        choices[j].querySelector('button').setAttribute('aria-pressed', String(i === j));
      });
    }
    row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') select(); });
    row.addEventListener('focusin', select);
    button.addEventListener('click', select);
  });
}
