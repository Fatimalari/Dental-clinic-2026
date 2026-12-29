const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Header: see-through over the hero, white after it, hidden while scrolling down.
const header = $('.header');
const hero = $('.hero');
let lastY = scrollY;
function onScroll() {
  const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
  header.classList.toggle('is-solid', y > hero.offsetTop + hero.offsetHeight - 64 || (y > 40 && y < lastY));
  if (Math.abs(y - lastY) < 6) return;
  header.classList.toggle('is-hidden', y > lastY && y > 120);
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Text and cards rise in as they come into view.
$$('.hero-text > *, .shelf h2, .look h2, .shelf .card, .look-set:first-of-type .card, .tile-text, .collab-text > *, .signup, .footer-links > div').forEach((el) => {
  const index = [...el.parentElement.children].indexOf(el);
  el.style.setProperty('--d', `${index * 0.07}s`);
  el.classList.add('rise');
});
const watcher = new IntersectionObserver((entries) => {
  entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    target.classList.add('is-in');
    watcher.unobserve(target);
  });
}, { rootMargin: '0px 0px -8% 0px' });
$$('.rise').forEach((el) => watcher.observe(el));

// Dialogs
const bag = $('.bag');
const menu = $('.menu');
$('.bag-open').addEventListener('click', () => bag.showModal());
$('.menu-open').addEventListener('click', () => menu.showModal());
[bag, menu].forEach((dialog) => dialog.addEventListener('click', (event) => {
  if (event.target === dialog || event.target.closest('.close, nav a')) dialog.close();
}));

// Bag
const items = new Map();
const colorOf = (card) => $('.swatches [aria-pressed="true"]', card).dataset.color;
function drawBag() {
  let count = 0;
  let total = 0;
  $('.bag-list').replaceChildren(...[...items].map(([key, item]) => {
    count += item.count;
    total += item.count * item.price;
    const row = document.createElement('li');
    row.innerHTML = `<img src="images/${key}.webp" alt=""><div>${item.name}<span>${item.color}, $${item.price}${item.count > 1 ? ` &times; ${item.count}` : ''}</span></div><button class="close" type="button" aria-label="Remove ${item.name}">Remove</button>`;
    $('button', row).addEventListener('click', (event) => {
      event.stopPropagation();
      items.delete(key);
      drawBag();
      $('.bag-top .close').focus();
    });
    return row;
  }));
  $('.bag-open b').textContent = count;
  $('.bag-total b').textContent = `$${total}`;
  $('.bag-empty').hidden = count > 0;
  $('.bag-total').hidden = $('.bag-note').hidden = count === 0;
}

// Product cards: save, change colour, add to bag
document.addEventListener('click', (event) => {
  const card = event.target.closest('.card');
  const button = event.target.closest('button');
  if (!card || !button) return;
  const { id, name, price } = card.dataset;

  if (button.matches('.heart')) {
    button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
  } else if (button.matches('.swatches button')) {
    const { color } = button.dataset;
    $$('.swatches button', card).forEach((other) => other.setAttribute('aria-pressed', other === button));
    const photo = $('.card-photo img', card);
    const next = new Image();
    next.src = `images/${id}-${color}.webp`;
    photo.classList.add('is-changing');
    Promise.all([next.decode().catch(() => {}), new Promise((done) => setTimeout(done, 180))]).then(() => {
      if (colorOf(card) !== color) return;
      photo.src = next.src;
      photo.alt = `${name} in ${color}`;
      photo.classList.remove('is-changing');
    });
  } else if (button.matches('.add')) {
    const color = colorOf(card);
    const key = `${id}-${color}`;
    const item = items.get(key) || { name, price: Number(price), color: color[0].toUpperCase() + color.slice(1), count: 0 };
    item.count += 1;
    items.set(key, item);
    drawBag();
    header.classList.remove('is-hidden');
    header.classList.add('is-solid');
    const open = $('.bag-open');
    open.classList.remove('is-bumped');
    void open.offsetWidth;
    open.classList.add('is-bumped');
    const label = $('span', button);
    label.textContent = 'Added';
    setTimeout(() => { label.textContent = 'Add to bag'; }, 1300);
  }
});

// Shop the look
const photos = $$('.look-photos img');
const sets = $$('.look-set');
let look = 0;
function showLook(step) {
  look = (look + step + photos.length) % photos.length;
  photos.forEach((photo, i) => {
    photo.classList.toggle('is-on', i === look);
    photo.toggleAttribute('aria-hidden', false);
    if (i !== look) photo.setAttribute('aria-hidden', 'true');
  });
  sets.forEach((set, i) => { set.hidden = i !== look; });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $$('.card', sets[look]).forEach((card, i) => card.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0' }], { duration: 550, delay: i * 60, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' }));
  }
  $('.look-count').textContent = `${look + 1} / ${photos.length}`;
}
$('.look-prev').addEventListener('click', () => showLook(-1));
$('.look-next').addEventListener('click', () => showLook(1));

// Footer: these pages do not exist yet, so their links stay put.
$$('[data-soon]').forEach((link) => link.addEventListener('click', (event) => event.preventDefault()));

// Sign-up form: checks the address only. Connect a mailing list here before launch.
$('.signup').addEventListener('submit', (event) => {
  event.preventDefault();
  const email = $('#email');
  const valid = email.value.trim() !== '' && email.checkValidity();
  email.setAttribute('aria-invalid', !valid);
  $('.signup-note').textContent = valid ? 'Thanks for signing up.' : 'Please enter a full email address, like you@email.com.';
  if (valid) event.target.reset();
  else email.focus();
});
