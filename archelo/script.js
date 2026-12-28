// Header menu: opens on click, closes on link, outside click or Escape.
const button = document.querySelector('.menu-btn');
const panel = document.getElementById('menu-panel');

function setOpen(open) {
  panel.hidden = !open;
  button.setAttribute('aria-expanded', open);
}

button.addEventListener('click', () => setOpen(panel.hidden));
panel.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) setOpen(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !panel.hidden) { setOpen(false); button.focus(); }
});

// Reviews: arrows or a sideways swipe move between them, looping at the ends.
const card = document.querySelector('.review-card');
const reviews = [...card.querySelectorAll('.review')];
const photos = [...document.querySelectorAll('.review-photo img')];
let current = 0;

function showReview(step) {
  current = (current + step + reviews.length) % reviews.length;
  for (const group of [reviews, photos]) {
    group.forEach((el, i) => {
      el.classList.toggle('is-on', i === current);
      el.removeAttribute('aria-hidden');
      if (i !== current) el.setAttribute('aria-hidden', 'true');
    });
  }
  card.querySelector('.review-count').textContent = `0${current + 1} / 0${reviews.length}`;
  card.querySelector('.review-bar span').style.transform = `scaleX(${(current + 1) / reviews.length})`;
}

card.addEventListener('click', (e) => {
  const arrow = e.target.closest('[data-step]');
  if (arrow) showReview(Number(arrow.dataset.step));
});

let touch = null;
card.addEventListener('touchstart', (e) => { touch = e.changedTouches[0]; }, { passive: true });
card.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) showReview(dx < 0 ? 1 : -1);
});
