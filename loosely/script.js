const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Header: hidden while scrolling down, back when scrolling up.
const header = $('.header');
let lastY = scrollY;
function onScroll() {
  const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
  if (Math.abs(y - lastY) < 6) return;
  header.classList.toggle('is-hidden', y > lastY && y > 120);
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Text and cards rise in as they come into view.
$$('.hero-text > :not(h1), .shelf h2, .look h2, .shelf .card, .look-set:first-of-type .card, .tile-text, .collab-text > *, .signup, .footer-links > div').forEach((el) => {
  const index = [...el.parentElement.children].indexOf(el);
  el.style.setProperty('--d', `${index * 0.07 + (el.closest('.hero:not(.sale)') ? 1 : 0)}s`);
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

// The giant name in the footer: letters rise one by one once a third of it is in view.
const giant = $('.footer-logo');
$$('span', giant).forEach((letter, i) => letter.style.setProperty('--i', i));
new IntersectionObserver(([{ isIntersecting }], self) => {
  if (!isIntersecting) return;
  giant.classList.add('is-in');
  self.disconnect();
}, { threshold: 0.33 }).observe(giant);

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Dialogs
const [bag, menu, search, saved] = ['.bag', '.menu', '.search', '.saved'].map((name) => $(name));
$('.bag-open').addEventListener('click', () => bag.showModal());
$('.menu-open').addEventListener('click', () => menu.showModal());
$('.search-open').addEventListener('click', () => { drawSearch(); search.showModal(); });
$$('.saved-open').forEach((button) => button.addEventListener('click', () => { menu.close(); drawSaved(); saved.showModal(); }));
[bag, menu, search, saved].forEach((dialog) => dialog.addEventListener('click', (event) => {
  if (event.target === dialog || event.target.closest('.close, nav a')) dialog.close();
}));

// Every product on the page, read from its first card
const products = new Map();
$$('.card').forEach((card) => {
  const { id, name, price, kind } = card.dataset;
  if (products.has(id)) return;
  const colors = $$('.swatches button', card).map((button) => button.dataset.color);
  products.set(id, { name, price: Number(price), color: colors[0], colors, words: `${name} ${kind} ${colors.join(' ')}`.toLowerCase() });
});
const capital = (word) => word[0].toUpperCase() + word.slice(1);

// Small product row with an Add button: search, saved items, "Goes well with"
function productRow(id, color = products.get(id).color) {
  const { name, price } = products.get(id);
  const row = document.createElement('li');
  row.innerHTML = `<img src="images/${id}-${color}.webp" alt=""><div><h3>${name}</h3><p>$${price}</p></div><button class="small-add" type="button" aria-label="Add ${name} to bag">Add</button>`;
  $('button', row).addEventListener('click', ({ currentTarget }) => {
    currentTarget.textContent = 'Added';
    addToBag(id, color);
    if (!currentTarget.isConnected) $('#bag-title').focus();
  });
  return row;
}

// Plays a CSS animation again, even if it has just played.
function replay(el, name) {
  el.classList.remove(name);
  void el.offsetWidth;
  el.classList.add(name);
}

// Bag
const freeShipping = 75;
const pairs = { hoodie: ['denim', 'runner'], shell: ['linen', 'runner'], shirt: ['wool', 'derby'], puffer: ['argyle', 'wool'], blazer: ['shirt', 'wool'], suede: ['denim', 'shirt'], denim: ['hoodie', 'derby'], derby: ['wool', 'argyle'], runner: ['hoodie', 'linen'], linen: ['shirt', 'runner'], argyle: ['wool', 'derby'], wool: ['argyle', 'derby'], jacket: ['hoodie', 'linen'] };
const items = new Map();
let flying = 0;
async function addToBag(id, color, from) {
  const key = `${id}-${color}`;
  const item = items.get(key) || { id, color, count: 0 };
  item.count += 1;
  items.set(key, item);
  if (from && !calm.matches) {
    flying += 1;
    drawBag();
    await flyToBag(`images/${key}.webp`, from);
    flying -= 1;
    drawBadge();
  } else {
    drawBag();
  }
  replay($('.bag-open'), 'is-bumped');
}
// A small photo of the product travels in a curve from the card to the bag icon.
async function flyToBag(src, from) {
  const start = from.getBoundingClientRect();
  const icon = $('.bag-open').getBoundingClientRect();
  // The header may still be sliding back in, so aim at where it will rest.
  const rest = Math.max(0, header.previousElementSibling.getBoundingClientRect().bottom);
  const top = rest + (icon.top - header.getBoundingClientRect().top);
  const photo = document.createElement('div');
  photo.className = 'flying';
  photo.innerHTML = `<img src="${src}" width="780" height="1000" alt="">`;
  document.body.append(photo);
  const { offsetWidth: w, offsetHeight: h } = photo;
  const left = start.left + (start.width - w) / 2;
  const y = start.top + (start.height - h) / 2;
  photo.style.left = `${left}px`;
  photo.style.top = `${y}px`;
  const dx = icon.left + icon.width / 2 - left - w / 2;
  const dy = top + icon.height / 2 - y - h / 2;
  const time = { duration: 850, fill: 'both' };
  photo.animate([{ translate: '0' }, { translate: `${dx}px 0` }], { ...time, easing: 'cubic-bezier(.45, 0, .7, .75)' });
  const flight = $('img', photo).animate([
    { translate: '0', scale: 0.6, opacity: 0, easing: 'cubic-bezier(.2, .7, .2, 1)' },
    { translate: '0 -10px', scale: 1, opacity: 1, offset: 0.22, easing: 'cubic-bezier(.35, .1, .3, 1)' },
    { opacity: 1, offset: 0.88 },
    { translate: `0 ${dy}px`, scale: 0.16, opacity: 0 },
  ], time);
  await flight.finished.catch(() => {});
  photo.remove();
}
function bagRow([key, item]) {
  const { name, price } = products.get(item.id);
  const row = document.createElement('li');
  row.innerHTML = `<img src="images/${key}.webp" alt=""><div><h3>${name}</h3><p>${capital(item.color)}</p><div class="count"><button type="button" aria-label="${item.count > 1 ? 'One less' : 'Remove'} ${name}">&minus;</button><span>${item.count}</span><button type="button" aria-label="One more ${name}">+</button></div></div><b>$${price * item.count}</b>`;
  $$('button', row).forEach((button, i) => button.addEventListener('click', () => {
    item.count += i ? 1 : -1;
    if (!item.count) items.delete(key);
    const at = [...row.parentElement.children].indexOf(row);
    drawBag();
    const same = item.count && $$('.count', bag)[at];
    (same ? $$('button', same)[i] : $('#bag-title')).focus();
  }));
  return row;
}
function drawBag() {
  const all = [...items.values()];
  const count = all.reduce((sum, item) => sum + item.count, 0);
  const total = all.reduce((sum, item) => sum + item.count * products.get(item.id).price, 0);
  $('.bag-list').replaceChildren(...[...items].map(bagRow));
  $('.panel-note', bag).hidden = count > 0;
  $('.bag-full').hidden = count === 0;
  $('.bag-total b').textContent = `$${total}`;
  $('.bag-note').textContent = '';
  $('.bag-ship span').textContent = total >= freeShipping ? 'You have free shipping' : `$${freeShipping - total} away from free shipping`;
  $('.bag-ship').style.setProperty('--part', `${Math.min(100, total / freeShipping * 100)}%`);
  const inBag = new Set(all.map((item) => item.id));
  const match = all.reverse().flatMap((item) => pairs[item.id]).find((id) => !inBag.has(id));
  $('.bag-pair').hidden = !match;
  $('.bag-pair ul').replaceChildren(...(match ? [productRow(match)] : []));
  drawBadge();
  $('.bag-open').setAttribute('aria-label', `Your bag, ${count} ${count === 1 ? 'item' : 'items'}`);
}
// The number waits for photos that are still on their way.
function drawBadge() {
  const landed = [...items.values()].reduce((sum, item) => sum + item.count, 0) - flying;
  const badge = $('.bag-open b');
  badge.hidden = landed <= 0;
  badge.textContent = landed;
}
// Connect a real checkout here before launch.
$('.checkout').addEventListener('click', () => { $('.bag-note').textContent = 'Checkout opens when the shop goes live.'; });

// Search
function drawSearch() {
  const words = $('input', search).value.toLowerCase().split(/\s+/).filter(Boolean);
  const found = [...products.keys()].filter((id) => words.every((word) => products.get(id).words.includes(word)));
  $('.finds', search).replaceChildren(...found.map((id) => productRow(id, products.get(id).colors.find((color) => words.includes(color)))));
  $('.panel-note', search).textContent = !found.length ? 'No matches. Try a colour or a type of clothing.' : words.length ? `${found.length} ${found.length === 1 ? 'match' : 'matches'}` : 'All products';
}
$('input', search).addEventListener('input', drawSearch);

// Saved items
const hearts = new Set();
function drawSaved() {
  $('.finds', saved).replaceChildren(...[...hearts].map((id) => productRow(id)));
  $('.panel-note', saved).hidden = hearts.size > 0;
}
function toggleHeart(id) {
  if (!hearts.delete(id)) hearts.add(id);
  $$(`.card[data-id="${id}"] .heart`).forEach((heart) => heart.setAttribute('aria-pressed', hearts.has(id)));
  const badge = $('.header .saved-open b');
  badge.hidden = hearts.size === 0;
  badge.textContent = hearts.size;
  $('.header .saved-open').setAttribute('aria-label', `Saved items, ${hearts.size}`);
}

// The new colour opens in a circle from the dot that was pressed, over the old photo.
async function bloom(card, dot, src) {
  const frame = $('.card-photo', card);
  const photo = $('img', frame);
  const next = new Image(780, 1000);
  next.src = src;
  next.alt = '';
  next.className = 'bloom';
  await next.decode().catch(() => {});
  if (dot.getAttribute('aria-pressed') !== 'true') return;
  if (!calm.matches) {
    const box = frame.getBoundingClientRect();
    const from = dot.getBoundingClientRect();
    const x = from.left + from.width / 2 - box.left;
    const y = from.top + from.height / 2 - box.top;
    const reach = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) * 1.05;
    // The newest circle goes on top of any that is still opening.
    [photo, ...$$('.bloom', frame)].at(-1).after(next);
    await next.animate(
      [{ clipPath: `circle(${y - box.height}px at ${x}px ${y}px)` }, { clipPath: `circle(${reach}px at ${x}px ${y}px)` }],
      { duration: 900, easing: 'cubic-bezier(.65, 0, .2, 1)', fill: 'both' },
    ).finished.catch(() => {});
  }
  photo.src = src;
  await photo.decode().catch(() => {});
  next.remove();
}

// Product cards: save, change colour, add to bag
const colorOf = (card) => $('.swatches [aria-pressed="true"]', card).dataset.color;
document.addEventListener('click', (event) => {
  const card = event.target.closest('.card');
  const button = event.target.closest('button');
  if (!card || !button) return;
  const { id, name } = card.dataset;

  if (button.matches('.heart')) {
    toggleHeart(id);
    button.classList.remove('is-popped');
    if (hearts.has(id)) {
      replay(button, 'is-popped');
      replay($('.header .saved-open'), 'is-bumped');
    }
  } else if (button.matches('.swatches button')) {
    const { color } = button.dataset;
    if (color === colorOf(card)) return;
    $$('.swatches button', card).forEach((other) => other.setAttribute('aria-pressed', other === button));
    $$('.worn', card).forEach((worn) => { worn.hidden = worn.dataset.color !== color; });
    $('.card-photo', card).classList.remove('show-worn');
    $('.card-photo img', card).alt = `${name} in ${color}`;
    bloom(card, button, `images/${id}-${color}.webp`);
  } else if (button.matches('.add')) {
    addToBag(id, colorOf(card), $('.card-photo', card));
    header.classList.remove('is-hidden');
    const label = $('span', button);
    label.textContent = 'Added';
    setTimeout(() => { label.textContent = 'Add to bag'; }, 1300);
  }
});

// Phones have no hover: tap the photo to see it worn, tap again to go back
$$('.card-photo').forEach((photo) => photo.addEventListener('click', (event) => {
  if (matchMedia('(hover: none)').matches && !event.target.closest('button')) photo.classList.toggle('show-worn');
}));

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
  if (!calm.matches) {
    $$('.card', sets[look]).forEach((card, i) => card.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0' }], { duration: 550, delay: i * 60, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' }));
  }
  $('.look-count').textContent = `${look + 1} / ${photos.length}`;
}
$('.look-prev').addEventListener('click', () => showLook(-1));
$('.look-next').addEventListener('click', () => showLook(1));

// Version B: the menu opens with pictures on hover, tap or Enter
const words = $$('.header nav > button');
let timer;
let openedAt = 0;
function openMega(word) {
  clearTimeout(timer);
  openedAt = scrollY;
  words.forEach((other) => {
    other.setAttribute('aria-expanded', other === word);
    other.nextElementSibling.classList.toggle('is-open', other === word);
  });
}
words.forEach((word) => {
  [word, word.nextElementSibling].forEach((el) => {
    el.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(timer);
      timer = setTimeout(openMega, 90, word);
    });
    el.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(timer);
      timer = setTimeout(openMega, 220);
    });
  });
  word.addEventListener('click', (event) => {
    const isOpen = word.getAttribute('aria-expanded') === 'true';
    openMega(isOpen && event.pointerType !== 'mouse' ? undefined : word);
  });
});
if (words.length) {
  const isOpen = () => $('.mega.is-open');
  addEventListener('scroll', () => { if (isOpen() && Math.abs(scrollY - openedAt) > 40) openMega(); }, { passive: true });
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    const word = isOpen().previousElementSibling;
    if (isOpen().contains(document.activeElement)) word.focus();
    openMega();
  });
  document.addEventListener('pointerdown', (event) => { if (isOpen() && !event.target.closest('.header nav')) openMega(); });
  $('.header nav').addEventListener('focusout', (event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) openMega(); });
  $$('.mega a').forEach((link) => link.addEventListener('click', (event) => {
    openMega();
    const { find, color, look: number } = link.dataset;
    if (number) showLook(Number(number) - look);
    if (!find) return;
    event.preventDefault();
    const card = $(`.card[data-id="${find}"]`);
    if (color && colorOf(card) !== color) $(`[data-color="${color}"]`, card).click();
    card.scrollIntoView({ block: 'center' });
    const title = $('h3', card);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }));
}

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
