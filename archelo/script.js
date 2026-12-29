// Preloader: stays long enough for the logo and name to play, and until the hero photo is ready (4 seconds at most).
const intro = document.querySelector('.intro');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const heroReady = document.querySelector('.hero-img').decode().catch(() => {});

Promise.all([wait(1900), Promise.race([heroReady, wait(4000)])]).then(() => {
  intro.classList.add('is-done');
  setTimeout(watchText, 450);
});

// Hero photo: drifts gently inside its frame as it rises to fill the screen, and the header turns see-through while it sits over the photo.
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
  const spare = heroImg.offsetHeight - photo.offsetHeight;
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

// Menu bar: slides away on the way down and comes back on the way up. Moves under 6px are ignored, so it never flickers.
let lastY = scrollY;

addEventListener('scroll', () => {
  const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight)); // ignores the bounce at either end
  if (y > header.offsetHeight && Math.abs(y - lastY) < 6) return;
  header.classList.toggle('is-hidden', y > header.offsetHeight && y > lastY);
  lastY = y;
}, { passive: true });

// Parallax: each photo slides up inside its frame between entering and leaving the screen, easing like the hero photo.
const drifts = [...document.querySelectorAll('.photo, .review-photo, .studio-frame, .cta')].map((frame) => ({ frame, imgs: frame.querySelectorAll('img'), at: null }));
let driftTime = 0;
let drifting = false;

function drift(time) {
  const step = 1 - Math.exp(-Math.max(0, Math.min(time - driftTime, 50)) / 110);
  driftTime = time;
  drifting = false;
  const moves = drifts.map((d) => {
    const { top, height } = d.frame.getBoundingClientRect();
    const target = Math.max(0, Math.min(1, (innerHeight - top) / (innerHeight + height)));
    const onScreen = top < innerHeight && top + height > 0;
    d.at = d.at === null || !onScreen ? target : d.at + (target - d.at) * step;
    if (Math.abs(target - d.at) < 0.0005) d.at = target;
    if (d.at !== target) drifting = true;
    return d.at * (d.imgs[0].offsetHeight - height);
  });
  drifts.forEach((d, i) => d.imgs.forEach((img) => { img.style.translate = `0 ${(-moves[i]).toFixed(2)}px`; }));
  if (drifting) requestAnimationFrame(drift);
}

function startDrift() {
  if (calm.matches || drifting) return;
  drifting = true;
  driftTime = performance.now();
  requestAnimationFrame(drift);
}

addEventListener('scroll', startDrift, { passive: true });
addEventListener('resize', startDrift);
startDrift();

// Section text: the same motion as the hero. Headings rise line by line, then the text and buttons follow, once, as they scroll into view.
const EASE = 'cubic-bezier(.2, .7, .2, 1)';
const GAP = 100; // ms between one line or block and the next
const textBlocks = document.querySelectorAll(`
  main h2, .studio-info > *, .stats > div, .split > div > *, .caption, .panel, .process-head p, .steps li,
  .reviews-head p, .review-card, .faq-call > *, .faq-list details, .cta-actions > *,
  .signup > *, .footer-links > div, .footer-bottom > *`);
const waiting = new Map(); // the element being watched -> the parts that rise together

if (!calm.matches) {
  for (const el of textBlocks) {
    const parts = el.matches('.steps li, .review-card') ? [...el.children] : el.matches('.panel') ? [...el.querySelectorAll('h3, p')] : [el];
    parts.forEach((part) => part.classList.add('is-waiting'));
    waiting.set(parts[0], parts);
  }
}

function watchText() {
  const watch = (rootMargin) => {
    let nextStart = 0;
    return new IntersectionObserver((entries, observer) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const now = performance.now();
        const start = Math.min(Math.max(nextStart, now), now + 600);
        const parts = waiting.get(target);
        parts.forEach((part) => part.classList.remove('is-waiting'));
        const count = target.matches('main h2') ? riseLines(target, start - now) : riseBlock(parts, start - now);
        nextStart = start + count * GAP;
      }
    }, { rootMargin });
  };
  const inPage = watch('0px 0px -12%');
  const inFooter = watch('0px'); // the page ends here, so nothing scrolls further up
  for (const el of waiting.keys()) (el.closest('.footer') ? inFooter : inPage).observe(el);
}

function riseBlock(parts, delay) {
  for (const part of parts) {
    part.animate({ opacity: [0, getComputedStyle(part).opacity], transform: ['translateY(48px)', 'none'] }, { duration: 950, delay, easing: EASE, fill: 'backwards' });
  }
  return 1;
}

// Wraps each line, as it falls on this screen, in a mask it can rise from. The heading's own markup comes back at the end.
function riseLines(heading, delay) {
  const original = [...heading.childNodes];
  const lines = [];
  const halfLine = parseFloat(getComputedStyle(heading).fontSize) / 2;
  let lastMiddle = -Infinity;

  const add = (piece, rect, em) => {
    const middle = (rect.top + rect.bottom) / 2;
    if (middle - lastMiddle > halfLine) lines.push([]);
    lastMiddle = middle;
    lines.at(-1).push({ piece, em });
  };
  const read = (node, em) => {
    if (node.nodeName === 'IMG') add(node.cloneNode(), node.getBoundingClientRect(), em);
    else if (node.nodeName !== '#text') node.childNodes.forEach((child) => read(child, em || node.nodeName === 'EM'));
    else {
      for (const word of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        add(word[0], range.getBoundingClientRect(), em);
      }
    }
  };
  original.forEach((node) => read(node, false));

  const rows = lines.map((line) => {
    const mask = document.createElement('span');
    const row = document.createElement('span');
    mask.className = 'rise-line';
    line.forEach(({ piece, em }, i) => {
      if (i) row.append(em && line[i - 1].em ? '' : ' ');
      if (!em) return row.append(piece);
      if (!i || !line[i - 1].em) row.append(document.createElement('em'));
      else row.lastElementChild.append(' ');
      row.lastElementChild.append(piece);
    });
    mask.append(row);
    return mask;
  });
  heading.replaceChildren(...rows.flatMap((row) => [row, ' ']));

  const moves = rows.map((mask, i) => mask.firstChild.animate({ transform: ['translateY(115%)', 'none'] }, { duration: 950, delay: delay + i * GAP, easing: EASE, fill: 'backwards' }));
  moves.at(-1).finished.finally(() => heading.replaceChildren(...original));
  return rows.length;
}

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
    ? 'Sign-up is not open yet. Email hello@atelierhorizon.studio and we will add you.'
    : 'Please enter a valid email address, like you@studio.com.';
  if (!valid) email.focus();
});
