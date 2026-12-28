// Preloader: stays long enough for the logo and name to play, and until the hero photo is ready (4 seconds at most).
const intro = document.querySelector('.intro');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const heroReady = document.querySelector('.hero-img').decode().catch(() => {});

Promise.all([wait(1900), Promise.race([heroReady, wait(4000)])]).then(() => intro.classList.add('is-done'));

// Hero photo: grows to full screen as it reaches the top, and the header turns see-through while it sits over the photo.
const header = document.querySelector('.header');
const stage = document.querySelector('.hero-stage');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function moveHero() {
  const { top, bottom } = stage.getBoundingClientRect();
  header.classList.toggle('on-photo', top <= header.offsetHeight / 2 && bottom > header.offsetHeight);
  if (bottom < 0) return;
  const start = top + scrollY;
  const left = calm.matches ? 0 : Math.max(0, Math.min(top, start));
  stage.style.setProperty('--top', `${left}px`);
  stage.style.setProperty('--p', 1 - left / start);
}

addEventListener('scroll', moveHero, { passive: true });
addEventListener('resize', moveHero);
moveHero();

// Full-screen menu. The dialog element handles Escape and keeps keyboard focus inside.
const menu = document.querySelector('.menu');
const menuLinks = [...menu.querySelectorAll('nav a')];
const menuPhotos = [...menu.querySelectorAll('.menu-photos img')];

document.querySelector('.menu-open').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', (e) => { if (e.target.closest('a, .menu-close')) menu.close(); });

menuLinks.forEach((link, n) => {
  const showPhoto = () => menuPhotos.forEach((img, i) => img.classList.toggle('is-on', i === n));
  link.addEventListener('pointerenter', showPhoto);
  link.addEventListener('focus', showPhoto);
});

// Expertise: one panel is open at a time. A mouse opens it on hover, touch and keyboard on press.
const panels = [...document.querySelectorAll('.panel')];

function openPanel(target) {
  for (const el of panels) {
    el.classList.toggle('is-open', el === target);
    el.querySelector('button').setAttribute('aria-expanded', el === target);
  }
}

for (const el of panels) {
  el.addEventListener('click', () => openPanel(el));
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') openPanel(el); });
}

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

// Newsletter: not connected to a mailing service yet, so it says so instead of pretending.
const signup = document.querySelector('.signup');
const note = document.getElementById('signup-note');

signup.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = signup.elements.email;
  const valid = email.value.trim() !== '' && email.validity.valid;
  email.setAttribute('aria-invalid', !valid);
  note.textContent = valid
    ? 'Sign-up is not open yet. Email hello@archelo.studio and we will add you.'
    : 'Please enter a valid email address, like you@studio.com.';
  if (!valid) email.focus();
});
