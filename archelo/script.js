// Preloader: stays long enough for the logo and name to play, and until the hero photo is ready (4 seconds at most).
const intro = document.querySelector('.intro');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const heroReady = document.querySelector('.hero-img').decode().catch(() => {});

Promise.all([wait(1900), Promise.race([heroReady, wait(4000)])]).then(() => intro.classList.add('is-done'));

// Hero photo: opens to full screen as it reaches the top, and the header turns see-through while it sits over the photo.
// The photo eases towards the scroll position instead of jumping with each tick of the wheel.
const header = document.querySelector('.header');
const stage = document.querySelector('.hero-stage');
const photo = document.querySelector('.hero-photo');
const heroImg = document.querySelector('.hero-img');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let glide = null; // eased distance from the photo to the top of the screen
let lastTime = 0;
let moving = false;

function drawHero(time) {
  const { top } = stage.getBoundingClientRect();
  const start = top + scrollY;
  const target = Math.max(0, Math.min(top, start));
  const step = 1 - Math.exp(-Math.max(0, Math.min(time - lastTime, 50)) / 130);
  lastTime = time;
  glide = glide === null ? target : glide + (target - glide) * step;
  if (Math.abs(target - glide) < 0.2) glide = target;

  const left = glide / start;
  const eased = left * left * (3 - 2 * left);
  const gutter = parseFloat(getComputedStyle(header).paddingLeft);
  const spare = heroImg.offsetHeight - photo.offsetHeight;
  photo.style.clipPath = `inset(0 ${(gutter * eased).toFixed(2)}px)`;
  heroImg.style.transform = `translate3d(0, ${(-spare * eased).toFixed(2)}px, 0)`;

  moving = glide !== target;
  if (moving) requestAnimationFrame(drawHero);
}

function onScroll() {
  const { top, bottom } = stage.getBoundingClientRect();
  // 180: turns white again early enough that the header's shade never falls on the next section.
  header.classList.toggle('on-photo', top <= header.offsetHeight / 2 && bottom > 180);
  if (calm.matches || moving) return;
  moving = true;
  lastTime = performance.now();
  requestAnimationFrame(drawHero);
}

addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { glide = null; onScroll(); });
onScroll();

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
